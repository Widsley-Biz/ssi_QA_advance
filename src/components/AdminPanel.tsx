import { useState, useEffect, useCallback, Fragment } from 'react';
import { Routes, Route, Link, useLocation, useSearchParams, Navigate } from 'react-router-dom';
import type { Profile, Team, Course, Level, Skill, RoleType } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  fetchProfiles,
  updateProfile,
  fetchTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  fetchCourses,
  fetchLevels,
  fetchSkills,
  fetchInvitations,
  createInvitation,
  deleteInvitation,
  sendInviteEmail,
  fetchCertifications,
  createCertification,
  updateCertification,
  deleteCertification,
  fetchUserCertifications,
  fetchMfExpenseIntakeLog,
  adminSetUserCertificationAcquired,
  isInTeam,
  addProfileTeam,
  removeProfileTeam,
} from '../lib/data';
import type { Invitation, CertificationRecord, MfExpenseIntakeLogEntry, UserCertification } from '../lib/data';
import AdminExamReport from './AdminExamReport';
import AdminExamSchedule from './AdminExamSchedule';

// ── Brand colors ──
const DEEP_BLUE = '#03202F';
const CYAN = '#3DB7E4';
const SEA_GREEN = '#50DAB0';
const MAGENTA = '#E21776';

const ROLE_LABELS: Record<RoleType, string> = {
  member: 'メンバー',
  leader: 'リーダー',
  board: '経営層',
  retired: '退職',
};

// ══════════════════════════════════════
// Confirmation Dialog
// ══════════════════════════════════════
function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div style={styles.overlay}>
      <div style={styles.dialog}>
        <p style={{ margin: '0 0 20px', fontSize: 15, lineHeight: 1.6 }}>{message}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={styles.btnSecondary}>キャンセル</button>
          <button onClick={onConfirm} style={styles.btnDanger}>実行</button>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════
// User Management Tab
// ══════════════════════════════════════
function UserManagement() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [retiredProfiles, setRetiredProfiles] = useState<Profile[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRetired, setShowRetired] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    message: string;
    action: () => Promise<void>;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [activeProfiles, allTeams] = await Promise.all([
        fetchProfiles(),
        fetchTeams(),
      ]);
      setProfiles(activeProfiles);
      setTeams(allTeams);

      // fetchProfiles filters out retired by default; we need a separate fetch
      // For retired users, we fetch all and filter client-side
      // Since the data layer filters retired, we work with what's available
      // API mode時は別途クエリが必要; 現状は空のまま
      setRetiredProfiles([]);
    } catch (err) {
      setError('データの取得に失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRoleChange = (profile: Profile, newRole: RoleType) => {
    if (newRole === profile.role) return;
    const label = ROLE_LABELS[newRole];
    setConfirmAction({
      message: `${profile.display_name} のロールを「${label}」に変更しますか？`,
      action: async () => {
        await updateProfile(profile.id, { role: newRole });
        if (newRole === 'retired') {
          setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
          setRetiredProfiles((prev) => [...prev, { ...profile, role: newRole }]);
        } else {
          setProfiles((prev) =>
            prev.map((p) => (p.id === profile.id ? { ...p, role: newRole } : p))
          );
        }
      },
    });
  };

  const handleTeamChange = async (profile: Profile, teamId: number | null) => {
    try {
      await updateProfile(profile.id, { team_id: teamId });
      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? { ...p, team_id: teamId } : p))
      );
    } catch {
      setError('チーム変更に失敗しました');
    }
  };

  const handleRestoreUser = (profile: Profile) => {
    setConfirmAction({
      message: `${profile.display_name} を復帰（メンバー）にしますか？`,
      action: async () => {
        await updateProfile(profile.id, { role: 'member' });
        setRetiredProfiles((prev) => prev.filter((p) => p.id !== profile.id));
        setProfiles((prev) => [...prev, { ...profile, role: 'member' }]);
      },
    });
  };

  const teamName = (teamId: number | null) =>
    teamId ? teams.find((t) => t.id === teamId)?.name ?? '不明' : '未所属';

  if (loading) return <div style={styles.loading}>読み込み中...</div>;
  if (error) return <div style={styles.error}>{error}</div>;

  return (
    <div>
      <h2 style={styles.sectionTitle}>ユーザー管理</h2>

      {confirmAction && (
        <ConfirmDialog
          message={confirmAction.message}
          onConfirm={async () => {
            try {
              await confirmAction.action();
              setConfirmAction(null);
            } catch (err) {
              setConfirmAction(null);
              alert(err instanceof Error ? err.message : '操作に失敗しました');
            }
          }}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>名前</th>
              <th style={styles.th}>メール</th>
              <th style={styles.th}>ロール</th>
              <th style={styles.th}>チーム</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id} style={styles.tr}>
                <td style={styles.td}>{p.display_name}</td>
                <td style={styles.tdEmail}>{p.email}</td>
                <td style={styles.td}>
                  <select
                    value={p.role}
                    onChange={(e) => handleRoleChange(p, e.target.value as RoleType)}
                    style={styles.select}
                  >
                    <option value="member">メンバー</option>
                    <option value="leader">リーダー</option>
                    <option value="board">経営層</option>
                    <option value="retired">退職</option>
                  </select>
                </td>
                <td style={styles.td}>
                  <select
                    value={p.team_id ?? ''}
                    onChange={(e) =>
                      handleTeamChange(p, e.target.value ? Number(e.target.value) : null)
                    }
                    style={styles.select}
                  >
                    <option value="">未所属</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {profiles.length === 0 && (
        <p style={styles.emptyMessage}>ユーザーがいません</p>
      )}

      {/* Retired users collapsed section */}
      {retiredProfiles.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <button
            onClick={() => setShowRetired(!showRetired)}
            style={styles.collapseToggle}
          >
            {showRetired ? '▼' : '▶'} 退職ユーザー ({retiredProfiles.length})
          </button>
          {showRetired && (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>名前</th>
                    <th style={styles.th}>メール</th>
                    <th style={styles.th}>元チーム</th>
                    <th style={styles.th}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {retiredProfiles.map((p) => (
                    <tr key={p.id} style={styles.tr}>
                      <td style={styles.td}>{p.display_name}</td>
                      <td style={styles.tdEmail}>{p.email}</td>
                      <td style={styles.td}>{teamName(p.team_id)}</td>
                      <td style={styles.td}>
                        <button
                          onClick={() => handleRestoreUser(p)}
                          style={styles.btnSmall}
                        >
                          復帰
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════
// Team Management Tab
// ══════════════════════════════════════
function TeamManagement() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    message: string;
    action: () => Promise<void>;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [allTeams, allProfiles] = await Promise.all([
        fetchTeams(),
        fetchProfiles(),
      ]);
      setTeams(allTeams);
      setProfiles(allProfiles);
    } catch (err) {
      setError('データの取得に失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const membersOfTeam = (teamId: number) =>
    profiles.filter((p) => isInTeam(p, teamId));

  const handleAddMember = async (teamId: number, profileId: string) => {
    if (!profileId) return;
    try {
      setError('');
      await addProfileTeam(profileId, teamId);
      await loadData();
    } catch (err) {
      setError('メンバー追加に失敗しました');
      console.error(err);
    }
  };

  const handleRemoveMember = async (teamId: number, profile: Profile) => {
    try {
      setError('');
      await removeProfileTeam(profile.id, teamId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'メンバー削除に失敗しました');
      console.error(err);
    }
  };

  const handleCreateTeam = async () => {
    const name = newTeamName.trim();
    if (!name) {
      setError('チーム名を入力してください');
      return;
    }
    if (teams.some((t) => t.name === name)) {
      setError('同じ名前のチームが既に存在します');
      return;
    }
    try {
      setError('');
      const created = await createTeam(name);
      setTeams((prev) => [...prev, created]);
      setNewTeamName('');
    } catch (err) {
      setError('チーム作成に失敗しました（API接続が必要です）');
      console.error(err);
    }
  };

  const handleEditTeam = async (teamId: number) => {
    const name = editingName.trim();
    if (!name) {
      setError('チーム名を入力してください');
      return;
    }
    if (teams.some((t) => t.name === name && t.id !== teamId)) {
      setError('同じ名前のチームが既に存在します');
      return;
    }
    try {
      setError('');
      await updateTeam(teamId, name);
      setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, name } : t)));
      setEditingTeamId(null);
      setEditingName('');
    } catch (err) {
      setError('チーム名の更新に失敗しました');
      console.error(err);
    }
  };

  const handleDeleteTeam = (team: Team) => {
    const members = membersOfTeam(team.id);
    if (members.length > 0) {
      setError(`「${team.name}」にはメンバーが${members.length}人所属しているため削除できません`);
      return;
    }
    setConfirmAction({
      message: `チーム「${team.name}」を削除しますか？`,
      action: async () => {
        await deleteTeam(team.id);
        setTeams((prev) => prev.filter((t) => t.id !== team.id));
      },
    });
  };

  const handleSetLeader = async (teamId: number, userId: string) => {
    try {
      setError('');
      // First, demote any existing leaders in this team to member
      const currentLeaders = profiles.filter(
        (p) => p.team_id === teamId && p.role === 'leader'
      );
      for (const leader of currentLeaders) {
        await updateProfile(leader.id, { role: 'member' });
      }
      // Promote the selected user
      if (userId) {
        await updateProfile(userId, { role: 'leader' });
      }
      // Reload profiles
      const updatedProfiles = await fetchProfiles();
      setProfiles(updatedProfiles);
    } catch (err) {
      setError('リーダー設定に失敗しました');
      console.error(err);
    }
  };

  if (loading) return <div style={styles.loading}>読み込み中...</div>;

  return (
    <div>
      <h2 style={styles.sectionTitle}>チーム管理</h2>

      {confirmAction && (
        <ConfirmDialog
          message={confirmAction.message}
          onConfirm={async () => {
            try {
              await confirmAction.action();
              setConfirmAction(null);
            } catch (err) {
              setConfirmAction(null);
              alert(err instanceof Error ? err.message : '操作に失敗しました');
            }
          }}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {error && <div style={styles.errorInline}>{error}</div>}

      {/* Create new team */}
      <div style={styles.createRow}>
        <input
          type="text"
          value={newTeamName}
          onChange={(e) => setNewTeamName(e.target.value)}
          placeholder="新しいチーム名"
          style={styles.input}
          onKeyDown={(e) => e.key === 'Enter' && handleCreateTeam()}
        />
        <button onClick={handleCreateTeam} style={styles.btnPrimary}>
          作成
        </button>
      </div>

      {/* Team list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
        {teams.map((team) => {
          const members = membersOfTeam(team.id);
          // リーダーは「主チーム」で判定する（追加所属で入っている他チームのリーダーを誤認しないように）
          const currentLeader = members.find((m) => m.role === 'leader' && m.team_id === team.id);
          const isEditing = editingTeamId === team.id;

          return (
            <div key={team.id} style={styles.teamCard}>
              <div style={styles.teamHeader}>
                {isEditing ? (
                  <div style={{ display: 'flex', gap: 8, flex: 1 }}>
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      style={styles.input}
                      onKeyDown={(e) => e.key === 'Enter' && handleEditTeam(team.id)}
                      autoFocus
                    />
                    <button onClick={() => handleEditTeam(team.id)} style={styles.btnSmall}>
                      保存
                    </button>
                    <button
                      onClick={() => {
                        setEditingTeamId(null);
                        setEditingName('');
                      }}
                      style={styles.btnSmallSecondary}
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={styles.teamName}>{team.name}</span>
                      <span style={styles.memberCount}>{members.length}人</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => {
                          setEditingTeamId(team.id);
                          setEditingName(team.name);
                        }}
                        style={styles.btnSmall}
                      >
                        編集
                      </button>
                      <button
                        onClick={() => handleDeleteTeam(team)}
                        style={styles.btnSmallDanger}
                      >
                        削除
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Leader selector */}
              <div style={styles.teamDetail}>
                <label style={styles.label}>リーダー:</label>
                <select
                  value={currentLeader?.id ?? ''}
                  onChange={(e) => handleSetLeader(team.id, e.target.value)}
                  style={styles.select}
                >
                  <option value="">未設定</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.display_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Member list */}
              {members.length > 0 && (
                <div style={styles.memberList}>
                  {members.map((m) => {
                    const isPrimary = m.team_id === team.id;
                    return (
                      <span key={m.id} style={styles.memberChip}>
                        {m.display_name}
                        {m.role === 'leader' && (
                          <span style={styles.leaderBadge}>L</span>
                        )}
                        {!isPrimary && (
                          <button
                            onClick={() => handleRemoveMember(team.id, m)}
                            style={styles.chipRemoveBtn}
                            title="このチームから外す（主チームはユーザー管理から変更）"
                          >
                            ✕
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Add member (additional team; primary team is set in User Management) */}
              <select
                value=""
                onChange={(e) => handleAddMember(team.id, e.target.value)}
                style={styles.addMemberSelect}
              >
                <option value="">＋ メンバーを追加（他チーム所属者も可）</option>
                {profiles
                  .filter((p) => !isInTeam(p, team.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.display_name}</option>
                  ))}
              </select>
            </div>
          );
        })}
      </div>

      {teams.length === 0 && (
        <p style={styles.emptyMessage}>チームがありません</p>
      )}
    </div>
  );
}

// ══════════════════════════════════════
// Master Data Tab
// ══════════════════════════════════════
function MasterData() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [expandedLevel, setExpandedLevel] = useState<number | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [c, l, s] = await Promise.all([
          fetchCourses(),
          fetchLevels(),
          fetchSkills(),
        ]);
        setCourses(c);
        setLevels(l);
        setSkills(s);
      } catch (err) {
        setError('マスタデータの取得に失敗しました');
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div style={styles.loading}>読み込み中...</div>;
  if (error) return <div style={styles.error}>{error}</div>;

  return (
    <div>
      <h2 style={styles.sectionTitle}>マスタ管理</h2>
      <p style={styles.hint}>
        現在は閲覧のみです。編集機能は今後追加予定です。
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {courses.map((course) => {
          const courseLevels = levels
            .filter((l) => l.course_id === course.id)
            .sort((a, b) => a.sort_order - b.sort_order);
          const isExpanded = expandedCourse === course.id;

          return (
            <div key={course.id} style={styles.treeNode}>
              <button
                onClick={() => setExpandedCourse(isExpanded ? null : course.id)}
                style={styles.treeToggle}
              >
                <span style={{ marginRight: 8 }}>{isExpanded ? '▼' : '▶'}</span>
                <span style={styles.courseLabel}>{course.name}</span>
                <span style={styles.courseType}>{course.type}</span>
              </button>

              {isExpanded && (
                <div style={styles.treeChildren}>
                  {courseLevels.map((level) => {
                    const levelSkills = skills
                      .filter((s) => s.level_id === level.id && s.course_id === course.id)
                      .sort((a, b) => a.no - b.no);
                    const isLevelExpanded = expandedLevel === level.id;

                    return (
                      <div key={level.id} style={styles.treeNode}>
                        <button
                          onClick={() =>
                            setExpandedLevel(isLevelExpanded ? null : level.id)
                          }
                          style={styles.treeToggle}
                        >
                          <span style={{ marginRight: 8 }}>
                            {isLevelExpanded ? '▼' : '▶'}
                          </span>
                          <span>{level.name}</span>
                          <span style={styles.kindBadge}>{level.kind}</span>
                          <span style={styles.skillCount}>
                            {levelSkills.length}スキル
                          </span>
                        </button>

                        {isLevelExpanded && (
                          <div style={styles.treeChildren}>
                            {levelSkills.map((skill) => (
                              <button
                                key={skill.id}
                                onClick={() =>
                                  setSelectedSkill(
                                    selectedSkill?.id === skill.id ? null : skill
                                  )
                                }
                                style={{
                                  ...styles.skillRow,
                                  background:
                                    selectedSkill?.id === skill.id
                                      ? '#e8f4fd'
                                      : 'transparent',
                                }}
                              >
                                <span style={styles.skillNo}>#{skill.no}</span>
                                <span style={styles.skillName}>{skill.name}</span>
                                <span style={styles.answerTypeBadge}>
                                  {skill.answer_type}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Skill detail panel */}
      {selectedSkill && (
        <div style={styles.detailPanel}>
          <div style={styles.detailHeader}>
            <h3 style={{ margin: 0, fontSize: 16, color: DEEP_BLUE }}>
              #{selectedSkill.no} {selectedSkill.name}
            </h3>
            <button
              onClick={() => setSelectedSkill(null)}
              style={styles.closeBtn}
            >
              ✕
            </button>
          </div>
          <div style={styles.detailGrid}>
            <div style={styles.detailItem}>
              <span style={styles.detailLabel}>カテゴリ</span>
              <span>{selectedSkill.category}</span>
            </div>
            <div style={styles.detailItem}>
              <span style={styles.detailLabel}>説明</span>
              <span>{selectedSkill.description || '---'}</span>
            </div>
            <div style={styles.detailItem}>
              <span style={styles.detailLabel}>ウェイト</span>
              <span>{selectedSkill.weight}</span>
            </div>
            <div style={styles.detailItem}>
              <span style={styles.detailLabel}>重要度</span>
              <span>{selectedSkill.importance ?? '---'}</span>
            </div>
            <div style={styles.detailItem}>
              <span style={styles.detailLabel}>回答タイプ</span>
              <span>{selectedSkill.answer_type === 'scale5' ? '5段階' : '二択'}</span>
            </div>
            <div style={styles.detailItem}>
              <span style={styles.detailLabel}>スコア除外</span>
              <span>{selectedSkill.score_excluded ? 'はい' : 'いいえ'}</span>
            </div>
            {selectedSkill.ref_note && (
              <div style={styles.detailItem}>
                <span style={styles.detailLabel}>参考メモ</span>
                <span>{selectedSkill.ref_note}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════
// Invite Management Tab
// ══════════════════════════════════════
interface InviteRow {
  email: string;
  role: string;
  teamId: string;
}

const emptyRow = (): InviteRow => ({ email: '', role: 'member', teamId: '' });

function InviteManagement() {
  const { user } = useAuth();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<InviteRow[]>([emptyRow()]);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [inv, t] = await Promise.all([fetchInvitations(), fetchTeams()]);
      setInvitations(inv);
      setTeams(t);
    } catch (err) {
      console.error('Failed to load invitations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const updateRow = (idx: number, field: keyof InviteRow, value: string) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const addRow = () => {
    if (rows.length >= 10) return;
    setRows(prev => [...prev, emptyRow()]);
  };

  const removeRow = (idx: number) => {
    if (rows.length <= 1) return;
    setRows(prev => prev.filter((_, i) => i !== idx));
  };

  const validRows = rows.filter(r => r.email.trim() && r.email.includes('@widsley.com'));

  const handleInvite = async () => {
    if (validRows.length === 0) {
      setFeedback('@widsley.com のアドレスを入力してください');
      return;
    }
    setSending(true);
    setFeedback('');
    let successCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    for (const row of validRows) {
      try {
        await createInvitation(
          row.email.trim(),
          row.role,
          row.teamId ? Number(row.teamId) : null,
          user?.id ?? '',
        );
        const teamName = row.teamId ? teams.find(t => t.id === Number(row.teamId))?.name ?? '' : '';
        await sendInviteEmail(row.email.trim(), row.role, teamName);
        successCount++;
      } catch (err: unknown) {
        failCount++;
        const msg = err instanceof Error ? err.message : '';
        errors.push(`${row.email}: ${msg.includes('duplicate') ? '既に招待済み' : '登録失敗'}`);
      }
    }

    if (successCount > 0) {
      setRows([emptyRow()]);
    }
    const parts: string[] = [];
    if (successCount > 0) parts.push(`${successCount}件の招待を送信しました`);
    if (failCount > 0) parts.push(`${failCount}件失敗: ${errors.join(', ')}`);
    setFeedback(parts.join('。'));
    await loadData();
    setSending(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('この招待を取り消しますか？')) return;
    try {
      await deleteInvitation(id);
      await loadData();
    } catch (err) {
      console.error('Failed to delete invitation:', err);
    }
  };

  const pendingInvitations = invitations.filter(i => i.status === 'pending');
  const acceptedInvitations = invitations.filter(i => i.status === 'accepted');

  if (loading) return <p style={{ color: '#999' }}>読み込み中...</p>;

  return (
    <div>
      {/* Invite form */}
      <div style={{
        background: '#f8fafc', borderRadius: 12, padding: '20px 24px', marginBottom: 24,
        border: '1px solid #e5eef5',
      }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 12px' }}>
          新規招待（最大10件）
        </h3>

        {/* Header row */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 6, padding: '0 4px' }}>
          <div style={{ flex: '1 1 200px', fontSize: 11, fontWeight: 600, color: '#888' }}>メールアドレス</div>
          <div style={{ flex: '0 0 110px', fontSize: 11, fontWeight: 600, color: '#888' }}>ロール</div>
          <div style={{ flex: '0 0 140px', fontSize: 11, fontWeight: 600, color: '#888' }}>チーム</div>
          <div style={{ flex: '0 0 28px' }} />
        </div>

        {/* Input rows */}
        {rows.map((row, idx) => (
          <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'center' }}>
            <input
              type="email"
              value={row.email}
              onChange={e => updateRow(idx, 'email', e.target.value)}
              placeholder="name@widsley.com"
              style={{ ...inputStyle, flex: '1 1 200px' }}
            />
            <select value={row.role} onChange={e => updateRow(idx, 'role', e.target.value)} style={{ ...inputStyle, flex: '0 0 110px' }}>
              <option value="member">メンバー</option>
              <option value="leader">リーダー</option>
              <option value="board">管理者</option>
            </select>
            <select value={row.teamId} onChange={e => updateRow(idx, 'teamId', e.target.value)} style={{ ...inputStyle, flex: '0 0 140px' }}>
              <option value="">未割当</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button
              onClick={() => removeRow(idx)}
              disabled={rows.length <= 1}
              style={{
                flex: '0 0 28px', height: 28, fontSize: 16, color: rows.length <= 1 ? '#ddd' : '#e74c3c',
                background: 'none', border: 'none', cursor: rows.length <= 1 ? 'default' : 'pointer', padding: 0,
              }}
            >
              ✕
            </button>
          </div>
        ))}

        {/* Add row + Submit */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
          {rows.length < 10 && (
            <button
              onClick={addRow}
              style={{
                padding: '6px 14px', fontSize: 13, fontWeight: 600, color: CYAN,
                background: `${CYAN}10`, border: `1px solid ${CYAN}30`, borderRadius: 8, cursor: 'pointer',
              }}
            >
              ＋ 行を追加
            </button>
          )}
          <button
            onClick={handleInvite}
            disabled={sending || validRows.length === 0}
            style={{
              padding: '8px 24px', fontSize: 14, fontWeight: 700, color: '#fff',
              background: sending || validRows.length === 0 ? '#ccc' : `linear-gradient(135deg, ${SEA_GREEN}, ${CYAN})`,
              border: 'none', borderRadius: 8, cursor: sending || validRows.length === 0 ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {sending ? '送信中...' : `${validRows.length}件を招待`}
          </button>
        </div>

        {feedback && (
          <div style={{
            marginTop: 10, fontSize: 13, fontWeight: 600,
            color: feedback.includes('失敗') || feedback.includes('既に') || feedback.includes('@') ? '#e74c3c' : SEA_GREEN,
          }}>
            {feedback}
          </div>
        )}
        <div style={{ marginTop: 10, fontSize: 12, color: '#999', lineHeight: 1.5 }}>
          招待登録と同時に招待メールが自動送信されます。<br />
          ユーザーが初回Googleログイン時に自動的にロール・チームが設定されます。
        </div>
      </div>

      {/* Pending invitations */}
      <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 12px' }}>
        招待中（{pendingInvitations.length}件）
      </h3>
      {pendingInvitations.length === 0 ? (
        <p style={{ color: '#999', fontSize: 13, marginBottom: 24 }}>なし</p>
      ) : (
        <div style={{ overflowX: 'auto', marginBottom: 24 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #eee' }}>
                <th style={thSt}>メール</th>
                <th style={thSt}>ロール</th>
                <th style={thSt}>チーム</th>
                <th style={thSt}>登録日</th>
                <th style={thSt}>操作</th>
              </tr>
            </thead>
            <tbody>
              {pendingInvitations.map(inv => (
                <tr key={inv.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={tdSt}>{inv.email}</td>
                  <td style={tdSt}>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 8,
                      background: inv.role === 'board' ? `${MAGENTA}15` : inv.role === 'leader' ? `${CYAN}15` : '#f0f0f0',
                      color: inv.role === 'board' ? MAGENTA : inv.role === 'leader' ? CYAN : '#666',
                    }}>
                      {ROLE_LABELS[inv.role as RoleType] ?? inv.role}
                    </span>
                  </td>
                  <td style={tdSt}>{teams.find(t => t.id === inv.team_id)?.name ?? '未割当'}</td>
                  <td style={tdSt}>{new Date(inv.created_at).toLocaleDateString('ja-JP')}</td>
                  <td style={tdSt}>
                    <button onClick={() => handleDelete(inv.id)} style={{
                      fontSize: 11, color: '#e74c3c', background: '#ffeaea',
                      border: '1px solid #f5c6cb', borderRadius: 6, padding: '3px 8px', cursor: 'pointer',
                    }}>
                      取消
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Accepted invitations */}
      {acceptedInvitations.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 12px' }}>
            承認済み（{acceptedInvitations.length}件）
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #eee' }}>
                  <th style={thSt}>メール</th>
                  <th style={thSt}>ロール</th>
                  <th style={thSt}>チーム</th>
                  <th style={thSt}>登録日</th>
                </tr>
              </thead>
              <tbody>
                {acceptedInvitations.map(inv => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={tdSt}>{inv.email}</td>
                    <td style={tdSt}>{ROLE_LABELS[inv.role as RoleType] ?? inv.role}</td>
                    <td style={tdSt}>{teams.find(t => t.id === inv.team_id)?.name ?? '未割当'}</td>
                    <td style={tdSt}>{new Date(inv.created_at).toLocaleDateString('ja-JP')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 10px', fontSize: 14, border: '1px solid #ddd', borderRadius: 8, background: '#fff' };
const thSt: React.CSSProperties = { textAlign: 'left', padding: '8px 10px', fontSize: 12, fontWeight: 700, color: '#8893A4' };
const tdSt: React.CSSProperties = { padding: '8px 10px', fontSize: 13, color: DEEP_BLUE };

// ══════════════════════════════════════
// Certification Management Tab
// ══════════════════════════════════════
const LEVEL_OPTIONS = [
  { value: 'academia', label: 'Academia' },
  { value: 'entry', label: 'Entry' },
  { value: 'associate', label: 'Associate' },
  { value: 'professional', label: 'Professional' },
  { value: 'expert', label: 'Expert' },
];
const CATEGORY_OPTIONS = ['国家資格', 'QA推奨', 'ベンダー系', 'ベンダーニュートラル系', 'AI系', '社内認定資格'];

/** 資格管理タブ内の各セクションを見た目で分けるカード。 */
function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 14, border: '1px solid #e5e7eb',
      padding: '20px 22px', marginBottom: 20, boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
    }}>
      {children}
    </div>
  );
}

/** 開閉できて、開いた中身は高さ上限+スクロールにできるセクション。 */
function CollapsibleSection({
  title, count, defaultOpen = false, maxHeight, children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  maxHeight?: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ marginBottom: 10 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8, width: '100%',
          background: '#f8fafc', border: '1px solid #eee', borderRadius: 8,
          padding: '8px 12px', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <span style={{ fontSize: 11, color: '#999', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }}>▶</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: DEEP_BLUE }}>{title}</span>
        {count !== undefined && <span style={{ fontSize: 12, color: '#999' }}>({count}件)</span>}
      </button>
      {open && (
        <div style={{ marginTop: 8, maxHeight, overflowY: maxHeight ? 'auto' : undefined }}>
          {children}
        </div>
      )}
    </div>
  );
}

function CertificationManagement() {
  const [certs, setCerts] = useState<CertificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLevel, setFilterLevel] = useState<string>('');
  const [editingCert, setEditingCert] = useState<CertificationRecord | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formAliases, setFormAliases] = useState('');
  const [formLevel, setFormLevel] = useState('entry');
  const [formCategory, setFormCategory] = useState('国家資格');
  const [formReward, setFormReward] = useState('');
  const [formNoReward, setFormNoReward] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchCertifications();
      setCerts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const openNew = () => {
    setIsNew(true);
    setEditingCert(null);
    setFormName('');
    setFormDesc('');
    setFormUrl('');
    setFormAliases('');
    setFormLevel('entry');
    setFormCategory('国家資格');
    setFormReward('');
    setFormNoReward(true);
    setFeedback('');
  };

  const openEdit = (cert: CertificationRecord) => {
    setIsNew(false);
    setEditingCert(cert);
    setFormName(cert.name);
    setFormDesc(cert.description);
    setFormUrl(cert.official_url ?? '');
    setFormAliases((cert.aliases ?? []).join(', '));
    setFormLevel(cert.level);
    setFormCategory(cert.category);
    setFormReward(cert.reward ?? '');
    setFormNoReward(!cert.reward);
    setFeedback('');
  };

  const handleSave = async () => {
    if (!formName.trim()) { setFeedback('資格名を入力してください'); return; }
    const trimmedUrl = formUrl.trim();
    if (trimmedUrl && !/^https?:\/\//.test(trimmedUrl)) {
      setFeedback('公式リンクはhttp://またはhttps://で始まるURLを入力してください');
      return;
    }
    setSaving(true);
    try {
      const rewardValue = formNoReward ? null : (formReward || null);
      const urlValue = trimmedUrl || null;
      if (isNew) {
        await createCertification({
          name: formName.trim(),
          description: formDesc,
          official_url: urlValue,
          level: formLevel,
          category: formCategory,
          reward: rewardValue,
          sort_order: certs.filter(c => c.level === formLevel).length + 1,
        });
        setFeedback('追加しました');
      } else if (editingCert) {
        const aliases = formAliases.split(',').map(a => a.trim()).filter(Boolean);
        await updateCertification(editingCert.id, {
          name: formName.trim(),
          description: formDesc,
          official_url: urlValue,
          aliases,
          level: formLevel,
          category: formCategory,
          reward: rewardValue,
        });
        setFeedback('更新しました');
      }
      await loadData();
      setTimeout(() => { setEditingCert(null); setIsNew(false); }, 800);
    } catch (err) {
      setFeedback('保存に失敗しました');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cert: CertificationRecord) => {
    if (!confirm(`「${cert.name}」を削除しますか？`)) return;
    try {
      await deleteCertification(cert.id);
      await loadData();
    } catch (err) {
      console.error(err);
      alert('削除に失敗しました');
    }
  };

  const filteredCerts = filterLevel ? certs.filter(c => c.level === filterLevel) : certs;
  const grouped = LEVEL_OPTIONS.map(lo => ({
    ...lo,
    certs: filteredCerts.filter(c => c.level === lo.value),
  })).filter(g => g.certs.length > 0);

  if (loading) return <p style={{ color: '#999' }}>読み込み中...</p>;

  return (
    <div>
      {/* MF経費連携ログ(自動反映・要確認の記録)を先頭に */}
      <MfExpenseIntakeLogSection certs={certs} />

      {/* メンバーの所持資格ロスター */}
      <UserCertificationRoster certs={certs} />

      {/* 資格マスタ管理 */}
      <SectionCard>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 12px' }}>資格マスタ管理</h3>

        {/* Header + actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <select value={filterLevel} onChange={e => setFilterLevel(e.target.value)} style={inputStyle}>
              <option value="">全レベル</option>
              {LEVEL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <span style={{ fontSize: 13, color: '#888', alignSelf: 'center' }}>{filteredCerts.length}件</span>
          </div>
          <button onClick={openNew} style={{
            padding: '8px 18px', fontSize: 13, fontWeight: 700, color: '#fff',
            background: `linear-gradient(135deg, ${SEA_GREEN}, ${CYAN})`,
            border: 'none', borderRadius: 8, cursor: 'pointer',
          }}>
            ＋ 資格を追加
          </button>
        </div>

        {/* Edit/New modal */}
        {(editingCert || isNew) && (
          <div style={{
            background: '#f8fafc', borderRadius: 12, padding: '20px 24px', marginBottom: 20,
            border: `1px solid ${CYAN}30`,
          }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 12px' }}>
            {isNew ? '新規資格' : `編集: ${editingCert?.name}`}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>資格名</label>
              <input value={formName} onChange={e => setFormName(e.target.value)} style={inputStyle} placeholder="資格名" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>説明</label>
              <textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} placeholder="資格の説明（任意）" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>公式リンク</label>
              <input value={formUrl} onChange={e => setFormUrl(e.target.value)} style={inputStyle} placeholder="https://（任意）" />
            </div>
            {!isNew && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>別名・表記ゆれ(カンマ区切り)</label>
                <input
                  value={formAliases}
                  onChange={e => setFormAliases(e.target.value)}
                  style={inputStyle}
                  placeholder="例: JSTQB FL, JSTQB Foundation Level"
                />
                <p style={{ fontSize: 11, color: '#999', margin: '4px 0 0' }}>
                  MF経費連携メールの表記ゆれ突合に使用します(新規作成時は保存後に編集してください)。
                </p>
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 150px' }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>レベル</label>
                <select value={formLevel} onChange={e => setFormLevel(e.target.value)} style={inputStyle}>
                  {LEVEL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div style={{ flex: '1 1 150px' }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>カテゴリ</label>
                <select value={formCategory} onChange={e => setFormCategory(e.target.value)} style={inputStyle}>
                  {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex: '1 1 200px' }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666' }}>資格手当</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formNoReward}
                      onChange={e => {
                        setFormNoReward(e.target.checked);
                        if (e.target.checked) setFormReward('');
                      }}
                    />
                    対象外
                  </label>
                  {!formNoReward && (
                    <input value={formReward} onChange={e => setFormReward(e.target.value)} style={inputStyle} placeholder="例: 報奨金10,000円" />
                  )}
                </div>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center' }}>
            <button onClick={handleSave} disabled={saving} style={{
              padding: '8px 20px', fontSize: 13, fontWeight: 700, color: '#fff',
              background: saving ? '#ccc' : `linear-gradient(135deg, ${SEA_GREEN}, ${CYAN})`,
              border: 'none', borderRadius: 8, cursor: saving ? 'wait' : 'pointer',
            }}>
              {saving ? '保存中...' : '保存'}
            </button>
            <button onClick={() => { setEditingCert(null); setIsNew(false); }} style={{
              padding: '8px 16px', fontSize: 13, color: '#666', background: '#f0f0f0',
              border: 'none', borderRadius: 8, cursor: 'pointer',
            }}>
              キャンセル
            </button>
            {feedback && <span style={{ fontSize: 13, fontWeight: 600, color: feedback.includes('失敗') ? '#e74c3c' : SEA_GREEN }}>{feedback}</span>}
          </div>
        </div>
        )}

        {/* Cert list, collapsible per level */}
        {grouped.map(g => (
          <CollapsibleSection key={g.value} title={g.label} count={g.certs.length} maxHeight={360}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {g.certs.map(cert => (
                <div key={cert.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 12px', background: '#fff', borderRadius: 8, border: '1px solid #eee', gap: 8,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: DEEP_BLUE }}>{cert.name}</div>
                    <div style={{ fontSize: 11, color: '#999' }}>
                      {cert.category}
                      {cert.description && ` — ${cert.description.slice(0, 40)}${cert.description.length > 40 ? '...' : ''}`}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button onClick={() => openEdit(cert)} style={{
                      fontSize: 11, color: CYAN, background: `${CYAN}10`, border: `1px solid ${CYAN}30`,
                      borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
                    }}>編集</button>
                    <button onClick={() => handleDelete(cert)} style={{
                      fontSize: 11, color: '#e74c3c', background: '#ffeaea', border: '1px solid #f5c6cb',
                      borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
                    }}>削除</button>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        ))}
      </SectionCard>
    </div>
  );
}

// ══════════════════════════════════════
// メンバーの所持資格ロスター
// ══════════════════════════════════════
const SOURCE_LABELS: Record<string, string> = {
  'system:mf-expense': 'MF経費(自動)',
};

function UserCertificationRoster({ certs }: { certs: CertificationRecord[] }) {
  const [rows, setRows] = useState<UserCertification[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupBy, setGroupBy] = useState<'user' | 'cert'>('user');

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [ucData, profileData] = await Promise.all([fetchUserCertifications(), fetchProfiles()]);
        setRows(ucData.filter(r => r.status === 'acquired'));
        setProfiles(profileData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const profileName = (id: string) => profiles.find(p => p.id === id)?.display_name ?? id;
  const certName = (id: number) => certs.find(c => c.id === id)?.name ?? `#${id}`;
  const sourceLabel = (confirmedBy: string | null) => {
    if (!confirmedBy) return '自己申告';
    if (confirmedBy in SOURCE_LABELS) return SOURCE_LABELS[confirmedBy];
    return `管理者確定(${profileName(confirmedBy)})`;
  };

  const sortedRows = rows.slice().sort((a, b) => (b.acquired_at ?? '').localeCompare(a.acquired_at ?? ''));

  // ユーザー別: userごとに保持資格一覧をまとめる(資格保持内容を人単位で見たい)
  const byUser = Object.values(
    sortedRows.reduce<Record<string, { key: string; label: string; rows: UserCertification[] }>>((acc, r) => {
      (acc[r.user_id] ??= { key: r.user_id, label: profileName(r.user_id), rows: [] }).rows.push(r);
      return acc;
    }, {}),
  ).sort((a, b) => a.label.localeCompare(b.label, 'ja'));

  // 資格別: 資格ごとに保持者一覧をまとめる(資格保持者を資格単位で見たい)
  const byCert = Object.values(
    sortedRows.reduce<Record<string, { key: string; label: string; rows: UserCertification[] }>>((acc, r) => {
      const key = String(r.certification_id);
      (acc[key] ??= { key, label: certName(r.certification_id), rows: [] }).rows.push(r);
      return acc;
    }, {}),
  ).sort((a, b) => a.label.localeCompare(b.label, 'ja'));

  const groups = groupBy === 'user' ? byUser : byCert;

  return (
    <SectionCard>
      <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 4px' }}>メンバーの所持資格一覧</h3>
      <p style={{ fontSize: 12, color: '#888', margin: '0 0 12px' }}>
        取得済み(acquired)の資格のみを表示します。MF経費連携で自動反映されたものと、自己申告・管理者確定のものが混在します。
      </p>
      {loading ? (
        <p style={{ color: '#999' }}>読み込み中...</p>
      ) : rows.length === 0 ? (
        <p style={{ fontSize: 13, color: '#aaa' }}>まだ記録がありません。</p>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            {([
              { key: 'user', label: 'ユーザー別(資格保持内容)' },
              { key: 'cert', label: '資格別(資格保持者)' },
            ] as const).map(opt => (
              <button
                key={opt.key}
                onClick={() => setGroupBy(opt.key)}
                style={{
                  padding: '5px 14px', fontSize: 12, fontWeight: 700, borderRadius: 999, cursor: 'pointer',
                  border: groupBy === opt.key ? 'none' : '1px solid #ddd',
                  background: groupBy === opt.key ? CYAN : '#fff',
                  color: groupBy === opt.key ? '#fff' : '#666',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <CollapsibleSection
            title={groupBy === 'user' ? 'ユーザー別 所持資格' : '資格別 保持者'}
            count={rows.length}
            defaultOpen
            maxHeight={420}
          >
            {groups.map(g => (
              <div key={g.key} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: DEEP_BLUE, marginBottom: 4 }}>
                  {g.label} <span style={{ fontSize: 11, fontWeight: 400, color: '#aaa' }}>({g.rows.length}件)</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={thSt}>{groupBy === 'user' ? '資格' : 'メンバー'}</th>
                        <th style={thSt}>取得日</th>
                        <th style={thSt}>確定元</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.rows.map(r => (
                        <tr key={r.id}>
                          <td style={tdSt}>{groupBy === 'user' ? certName(r.certification_id) : profileName(r.user_id)}</td>
                          <td style={tdSt}>{r.acquired_at ? new Date(r.acquired_at).toLocaleDateString('ja-JP') : '—'}</td>
                          <td style={tdSt}>{sourceLabel(r.confirmed_by)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </CollapsibleSection>
        </>
      )}
    </SectionCard>
  );
}

// ══════════════════════════════════════
// MF経費連携ログ
// ══════════════════════════════════════
const ACTION_LABELS: Record<MfExpenseIntakeLogEntry['action_taken'], { label: string; color: string; bg: string }> = {
  acquired_set: { label: '反映済み', color: '#16a34a', bg: '#ecfdf5' },
  needs_review: { label: '未反映(要確認)', color: '#e74c3c', bg: '#ffeaea' },
  ignored: { label: '無視', color: '#999', bg: '#f3f4f6' },
};

function MfExpenseIntakeLogSection({ certs }: { certs: CertificationRecord[] }) {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<MfExpenseIntakeLogEntry[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [formUserId, setFormUserId] = useState('');
  const [formCertId, setFormCertId] = useState('');
  const [formAcquiredAt, setFormAcquiredAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const highlightId = Number(searchParams.get('intake')) || null;

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [logData, profileData] = await Promise.all([fetchMfExpenseIntakeLog(), fetchProfiles()]);
      setLogs(logData);
      setProfiles(profileData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!highlightId || logs.length === 0) return;
    const el = document.getElementById(`mf-log-row-${highlightId}`);
    el?.scrollIntoView({ block: 'center' });
  }, [highlightId, logs]);

  const openResolve = (entry: MfExpenseIntakeLogEntry) => {
    setResolvingId(entry.id);
    setFormUserId('');
    setFormCertId('');
    setFormAcquiredAt(new Date().toISOString().slice(0, 10));
    setFeedback('');
  };

  const handleResolve = async (entry: MfExpenseIntakeLogEntry) => {
    if (!formUserId || !formCertId) { setFeedback('メンバーと資格を選択してください'); return; }
    setSaving(true);
    try {
      await adminSetUserCertificationAcquired({
        user_id: formUserId,
        certification_id: Number(formCertId),
        acquired_at: formAcquiredAt,
        mf_application_url: entry.mf_application_url,
        log_id: entry.id,
      });
      setFeedback('反映しました');
      await loadData();
      setTimeout(() => setResolvingId(null), 600);
    } catch (err) {
      console.error(err);
      setFeedback('反映に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionCard>
      <h3 style={{ fontSize: 15, fontWeight: 700, color: DEEP_BLUE, margin: '0 0 4px' }}>MF経費連携ログ</h3>
      <p style={{ fontSize: 12, color: '#888', margin: '0 0 12px' }}>
        MF経費で承認済みの資格受験料申請をAPIで定期取得した記録です(新しい順、最大200件)。
        申請者・資格名はMF経費の承認済みデータそのものです。「未反映」はSkillCheck側の
        メンバー・資格と機械的に一意に特定できなかったもので、手動で反映できます。
      </p>
      {loading ? (
        <p style={{ color: '#999' }}>読み込み中...</p>
      ) : logs.length === 0 ? (
        <p style={{ fontSize: 13, color: '#aaa' }}>まだ記録がありません。</p>
      ) : (
        <CollapsibleSection title="連携ログ" count={logs.length} defaultOpen={highlightId !== null} maxHeight={480}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thSt}>申請日</th>
                  <th style={thSt}>申請者</th>
                  <th style={thSt}>資格(申請時の入力)</th>
                  <th style={thSt}>リンク</th>
                  <th style={thSt}>状態</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(entry => {
                  const action = ACTION_LABELS[entry.action_taken];
                  const isHighlighted = highlightId === entry.id;
                  const submittedAt = entry.parsed?.submittedAt;
                  return (
                    <Fragment key={entry.id}>
                      <tr id={`mf-log-row-${entry.id}`} style={{ background: isHighlighted ? '#eef8ff' : undefined }}>
                        <td style={tdSt}>{submittedAt ? new Date(submittedAt).toLocaleDateString('ja-JP') : new Date(entry.received_at).toLocaleDateString('ja-JP')}</td>
                        <td style={tdSt}>{entry.matched_user_name ?? entry.parsed?.applicantNameGuess ?? '不明'}</td>
                        <td style={tdSt}>{entry.matched_certification_name ?? entry.parsed?.certificationNameGuess ?? '(未入力)'}</td>
                        <td style={tdSt}>
                          {entry.mf_application_url && (
                            <a href={entry.mf_application_url} target="_blank" rel="noopener noreferrer" style={{ color: CYAN }}>
                              開く ↗
                            </a>
                          )}
                        </td>
                        <td style={tdSt}>
                          <span style={{
                            fontSize: 11, fontWeight: 700, color: action.color, background: action.bg,
                            padding: '3px 10px', borderRadius: 999, whiteSpace: 'nowrap',
                          }}>
                            {action.label}
                          </span>
                          {entry.action_taken === 'needs_review' && (
                            resolvingId === entry.id ? null : (
                              <button onClick={() => openResolve(entry)} style={{
                                marginLeft: 8, fontSize: 11, color: CYAN, background: `${CYAN}10`, border: `1px solid ${CYAN}30`,
                                borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
                              }}>
                                手動で反映する
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                      {entry.action_taken === 'needs_review' && entry.parsed?.reviewReason && resolvingId !== entry.id && (
                        <tr>
                          <td colSpan={5} style={{ ...tdSt, color: '#e74c3c', fontSize: 11, paddingTop: 0 }}>
                            理由: {entry.parsed.reviewReason}
                          </td>
                        </tr>
                      )}
                      {entry.action_taken === 'needs_review' && resolvingId === entry.id && (
                        <tr>
                          <td colSpan={5} style={{ padding: '10px 12px', background: '#f8fafc' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <select value={formUserId} onChange={e => setFormUserId(e.target.value)} style={{ ...inputStyle, flex: '1 1 180px' }}>
                                  <option value="">メンバーを選択</option>
                                  {profiles.map(p => <option key={p.id} value={p.id}>{p.display_name}({p.email})</option>)}
                                </select>
                                <select value={formCertId} onChange={e => setFormCertId(e.target.value)} style={{ ...inputStyle, flex: '1 1 180px' }}>
                                  <option value="">資格を選択</option>
                                  {certs.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <input type="date" value={formAcquiredAt} onChange={e => setFormAcquiredAt(e.target.value)} style={{ ...inputStyle, flex: '0 1 150px' }} />
                              </div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <button onClick={() => handleResolve(entry)} disabled={saving} style={{
                                  padding: '6px 16px', fontSize: 12, fontWeight: 700, color: '#fff',
                                  background: saving ? '#ccc' : `linear-gradient(135deg, ${SEA_GREEN}, ${CYAN})`,
                                  border: 'none', borderRadius: 6, cursor: saving ? 'wait' : 'pointer',
                                }}>
                                  {saving ? '反映中...' : '反映する'}
                                </button>
                                <button onClick={() => setResolvingId(null)} style={{
                                  padding: '6px 14px', fontSize: 12, color: '#666', background: '#f0f0f0',
                                  border: 'none', borderRadius: 6, cursor: 'pointer',
                                }}>
                                  キャンセル
                                </button>
                                {feedback && <span style={{ fontSize: 12, fontWeight: 600, color: feedback.includes('失敗') ? '#e74c3c' : SEA_GREEN }}>{feedback}</span>}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CollapsibleSection>
      )}
    </SectionCard>
  );
}

// ══════════════════════════════════════
// AdminPanel (root)
// ══════════════════════════════════════
export default function AdminPanel() {
  const location = useLocation();

  const tabs = [
    { path: '/admin/invite', label: '招待' },
    { path: '/admin/users', label: 'ユーザー管理' },
    { path: '/admin/teams', label: 'チーム管理' },
    { path: '/admin/certs', label: '資格管理' },
    { path: '/admin/master', label: 'マスタ管理' },
    { path: '/admin/exam-report', label: '試験レポート' },
    { path: '/admin/exam-schedule', label: '試験日程' },
  ];

  const activeTab = tabs.find((t) => location.pathname.startsWith(t.path))?.path ?? '/admin/users';

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <h1 style={styles.pageTitle}>管理パネル</h1>

        {/* Tab navigation */}
        <nav style={styles.tabBar}>
          {tabs.map((tab) => (
            <Link
              key={tab.path}
              to={tab.path}
              style={{
                ...styles.tab,
                ...(activeTab === tab.path ? styles.tabActive : {}),
              }}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        {/* Tab content */}
        <div style={styles.tabContent}>
          <Routes>
            <Route path="invite" element={<InviteManagement />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="teams" element={<TeamManagement />} />
            <Route path="certs" element={<CertificationManagement />} />
            <Route path="master" element={<MasterData />} />
            <Route path="exam-report" element={<AdminExamReport />} />
            <Route path="exam-schedule" element={<AdminExamSchedule />} />
            <Route path="" element={<Navigate to="/admin/invite" replace />} />
            <Route path="*" element={<Navigate to="/admin/invite" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════
// Styles
// ══════════════════════════════════════
const styles: Record<string, React.CSSProperties> = {
  // Layout
  container: {
    minHeight: 'calc(100vh - 64px)',
    background: '#f5f7fa',
    padding: '24px 16px',
  },
  content: {
    maxWidth: 1000,
    margin: '0 auto',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 800,
    color: DEEP_BLUE,
    margin: '0 0 20px',
  },

  // Tabs
  tabBar: {
    display: 'flex',
    gap: 0,
    borderBottom: `2px solid #e0e0e0`,
    marginBottom: 24,
    overflowX: 'auto',
  },
  tab: {
    padding: '10px 20px',
    fontSize: 14,
    fontWeight: 600,
    color: '#666',
    textDecoration: 'none',
    borderBottom: '2px solid transparent',
    marginBottom: -2,
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  },
  tabActive: {
    color: CYAN,
    borderBottomColor: CYAN,
  },
  tabContent: {
    background: '#fff',
    borderRadius: 10,
    padding: 24,
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },

  // Section
  sectionTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: DEEP_BLUE,
    margin: '0 0 16px',
  },

  // Table
  tableWrapper: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 14,
  },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    fontWeight: 700,
    fontSize: 12,
    color: '#888',
    textTransform: 'uppercase',
    borderBottom: '2px solid #eee',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid #f0f0f0',
  },
  td: {
    padding: '10px 12px',
    verticalAlign: 'middle',
  },
  tdEmail: {
    padding: '10px 12px',
    verticalAlign: 'middle',
    fontSize: 13,
    color: '#666',
    maxWidth: 200,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },

  // Form elements
  select: {
    padding: '6px 10px',
    borderRadius: 6,
    border: '1px solid #ddd',
    fontSize: 13,
    background: '#fff',
    cursor: 'pointer',
    minWidth: 100,
  },
  input: {
    padding: '8px 12px',
    borderRadius: 6,
    border: '1px solid #ddd',
    fontSize: 14,
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: '#666',
    whiteSpace: 'nowrap',
  },

  // Buttons
  btnPrimary: {
    padding: '8px 20px',
    borderRadius: 6,
    border: 'none',
    background: CYAN,
    color: '#fff',
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  btnSecondary: {
    padding: '8px 16px',
    borderRadius: 6,
    border: '1px solid #ddd',
    background: '#fff',
    color: '#333',
    fontWeight: 600,
    fontSize: 13,
    cursor: 'pointer',
  },
  btnDanger: {
    padding: '8px 16px',
    borderRadius: 6,
    border: 'none',
    background: MAGENTA,
    color: '#fff',
    fontWeight: 700,
    fontSize: 13,
    cursor: 'pointer',
  },
  btnSmall: {
    padding: '4px 12px',
    borderRadius: 5,
    border: 'none',
    background: CYAN,
    color: '#fff',
    fontWeight: 600,
    fontSize: 12,
    cursor: 'pointer',
  },
  btnSmallSecondary: {
    padding: '4px 12px',
    borderRadius: 5,
    border: '1px solid #ddd',
    background: '#fff',
    color: '#666',
    fontWeight: 600,
    fontSize: 12,
    cursor: 'pointer',
  },
  btnSmallDanger: {
    padding: '4px 12px',
    borderRadius: 5,
    border: 'none',
    background: MAGENTA,
    color: '#fff',
    fontWeight: 600,
    fontSize: 12,
    cursor: 'pointer',
  },

  // Collapse toggle
  collapseToggle: {
    background: 'none',
    border: 'none',
    fontSize: 14,
    fontWeight: 600,
    color: '#666',
    cursor: 'pointer',
    padding: '8px 0',
  },

  // Create row
  createRow: {
    display: 'flex',
    gap: 12,
    marginBottom: 8,
  },

  // Team card
  teamCard: {
    border: '1px solid #e8e8e8',
    borderRadius: 10,
    padding: 16,
    background: '#fafbfc',
  },
  teamHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  teamName: {
    fontSize: 16,
    fontWeight: 700,
    color: DEEP_BLUE,
  },
  memberCount: {
    fontSize: 12,
    fontWeight: 600,
    color: CYAN,
    background: '#e8f4fd',
    padding: '2px 8px',
    borderRadius: 10,
  },
  teamDetail: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  memberList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  memberChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    fontSize: 13,
    padding: '4px 10px',
    background: '#fff',
    border: '1px solid #e0e0e0',
    borderRadius: 16,
  },
  chipRemoveBtn: {
    border: 'none',
    background: 'none',
    color: '#aaa',
    cursor: 'pointer',
    fontSize: 11,
    padding: 0,
    marginLeft: 2,
  },
  addMemberSelect: {
    marginTop: 10,
    padding: '6px 10px',
    borderRadius: 8,
    border: '1px solid #ddd',
    fontSize: 12.5,
    background: '#fff',
    color: '#666',
    cursor: 'pointer',
  },
  leaderBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 18,
    height: 18,
    borderRadius: 9,
    background: SEA_GREEN,
    color: '#fff',
    fontSize: 10,
    fontWeight: 800,
  },

  // Tree (master data)
  treeNode: {
    borderLeft: '2px solid #e8e8e8',
  },
  treeToggle: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    width: '100%',
    padding: '8px 12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 14,
    textAlign: 'left',
    color: DEEP_BLUE,
    fontWeight: 600,
  },
  treeChildren: {
    paddingLeft: 20,
  },
  courseLabel: {
    fontWeight: 700,
  },
  courseType: {
    fontSize: 11,
    fontWeight: 600,
    color: '#fff',
    background: SEA_GREEN,
    padding: '1px 8px',
    borderRadius: 8,
    marginLeft: 8,
  },
  kindBadge: {
    fontSize: 11,
    fontWeight: 600,
    color: CYAN,
    background: '#e8f4fd',
    padding: '1px 6px',
    borderRadius: 6,
    marginLeft: 6,
  },
  skillCount: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
  },
  skillRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    padding: '6px 12px',
    border: 'none',
    cursor: 'pointer',
    fontSize: 13,
    textAlign: 'left',
    borderRadius: 4,
    transition: 'background 0.1s',
  },
  skillNo: {
    fontSize: 12,
    color: '#999',
    fontWeight: 600,
    minWidth: 32,
  },
  skillName: {
    flex: 1,
    color: DEEP_BLUE,
  },
  answerTypeBadge: {
    fontSize: 11,
    color: '#888',
    background: '#f0f0f0',
    padding: '1px 6px',
    borderRadius: 4,
  },

  // Detail panel
  detailPanel: {
    marginTop: 20,
    padding: 20,
    background: '#f8fbfd',
    borderRadius: 10,
    border: `1px solid ${CYAN}33`,
  },
  detailHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: 18,
    color: '#999',
    cursor: 'pointer',
    padding: 4,
  },
  detailGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: 12,
  },
  detailItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    fontSize: 14,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: 700,
    color: '#888',
    textTransform: 'uppercase',
  },

  // Dialog
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  dialog: {
    background: '#fff',
    borderRadius: 12,
    padding: 24,
    maxWidth: 400,
    width: '90%',
    boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
  },

  // States
  loading: {
    textAlign: 'center',
    padding: 40,
    color: '#888',
    fontSize: 15,
  },
  error: {
    textAlign: 'center',
    padding: 40,
    color: MAGENTA,
    fontSize: 15,
  },
  errorInline: {
    padding: '10px 14px',
    borderRadius: 8,
    background: '#fef2f6',
    color: MAGENTA,
    fontSize: 13,
    marginBottom: 12,
  },
  emptyMessage: {
    textAlign: 'center',
    padding: 24,
    color: '#aaa',
    fontSize: 14,
  },
  hint: {
    fontSize: 13,
    color: '#888',
    marginBottom: 16,
    fontStyle: 'italic',
  },
};
