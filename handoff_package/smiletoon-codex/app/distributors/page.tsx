"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type SettlementType = "RS" | "MG" | "RS+MG";

type Distributor = {
  id: string;
  name: string;
  businessNo: string;
  ceoName: string;
  managerName: string;
  managerEmail: string;
  managerPhone: string;
  address: string;
  loginId: string;
  loginPassword: string;
  settlementType: SettlementType;
  ratePercent: number;
  bankName: string;
  accountOwner: string;
  accountNumber: string;
  memo: string;
};

const distributorsSeed: Distributor[] = [
  {
    id: "d1",
    name: "Toomics",
    businessNo: "123-45-67890",
    ceoName: "김대표",
    managerName: "박정산",
    managerEmail: "finance@toomics.com",
    managerPhone: "010-1234-5678",
    address: "서울시 강남구 테헤란로 00",
    loginId: "toomics_admin",
    loginPassword: "abc12345",
    settlementType: "RS",
    ratePercent: 20,
    bankName: "국민은행",
    accountOwner: "투믹스",
    accountNumber: "110-123-456789",
    memo: "정상 운영",
  },
  {
    id: "d2",
    name: "Manta",
    businessNo: "987-65-43210",
    ceoName: "이대표",
    managerName: "최관리",
    managerEmail: "settle@manta.com",
    managerPhone: "010-2222-3333",
    address: "서울시 마포구 월드컵북로 00",
    loginId: "manta_admin",
    loginPassword: "manta2026",
    settlementType: "RS+MG",
    ratePercent: 18,
    bankName: "신한은행",
    accountOwner: "만타",
    accountNumber: "100-222-333444",
    memo: "분기별 조건 변경 가능",
  },
  {
    id: "d3",
    name: "Lezhin",
    businessNo: "111-22-33333",
    ceoName: "정대표",
    managerName: "한재무",
    managerEmail: "biz@lezhin.com",
    managerPhone: "010-9999-7777",
    address: "서울시 중구 을지로 00",
    loginId: "lezhin_admin",
    loginPassword: "lz!12345",
    settlementType: "MG",
    ratePercent: 0,
    bankName: "우리은행",
    accountOwner: "레진",
    accountNumber: "200-333-444555",
    memo: "MG 고정지급",
  },
];

function createDistributorDraft(nextId: string): Distributor {
  return {
    id: nextId,
    name: "",
    businessNo: "",
    ceoName: "",
    managerName: "",
    managerEmail: "",
    managerPhone: "",
    address: "",
    loginId: "",
    loginPassword: "",
    settlementType: "RS",
    ratePercent: 0,
    bankName: "",
    accountOwner: "",
    accountNumber: "",
    memo: "",
  };
}

export default function DistributorManagementPage() {
  const router = useRouter();
  const [distributors, setDistributors] = useState<Distributor[]>(distributorsSeed);
  const [registerForm, setRegisterForm] = useState<Distributor | null>(null);
  const [registerIdCheckMessage, setRegisterIdCheckMessage] = useState("");
  const [editTarget, setEditTarget] = useState<Distributor | null>(null);
  const [editForm, setEditForm] = useState<Distributor | null>(null);
  const [editIdCheckMessage, setEditIdCheckMessage] = useState("");

  const nextId = useMemo(() => {
    const nextNumber =
      distributors.reduce((max, item) => {
        const match = item.id.match(/^d(\d+)$/);
        if (!match) {
          return max;
        }
        return Math.max(max, Number(match[1]));
      }, 0) + 1;
    return `d${nextNumber}`;
  }, [distributors]);

  const openRegisterForm = () => {
    setRegisterForm(createDistributorDraft(nextId));
    setRegisterIdCheckMessage("");
  };

  const openEditForm = (target: Distributor) => {
    setEditTarget(target);
    setEditForm({ ...target });
    setEditIdCheckMessage("");
  };

  const runRegisterDuplicateIdCheck = () => {
    if (!registerForm) {
      return;
    }
    const duplicated = distributors.some(
      (item) => item.loginId.toLowerCase() === registerForm.loginId.toLowerCase(),
    );
    setRegisterIdCheckMessage(
      duplicated ? "중복 아이디가 있습니다. 다시 확인해 주세요" : "사용 가능한 아이디입니다.",
    );
  };

  const runEditDuplicateIdCheck = () => {
    if (!editForm || !editTarget) {
      return;
    }
    const duplicated = distributors.some(
      (item) =>
        item.id !== editTarget.id &&
        item.loginId.toLowerCase() === editForm.loginId.toLowerCase(),
    );
    setEditIdCheckMessage(
      duplicated ? "중복 아이디가 있습니다. 다시 확인해 주세요" : "사용 가능한 아이디입니다.",
    );
  };

  const validateCommon = (
    form: Distributor,
    duplicated: boolean,
  ): { ok: boolean; message?: string } => {
    const requiredValues = [
      form.name,
      form.businessNo,
      form.ceoName,
      form.loginId,
      form.loginPassword,
    ];
    if (requiredValues.some((value) => !value.trim())) {
      return { ok: false, message: "* 필수값을 모두 입력해 주세요." };
    }
    if (duplicated) {
      return { ok: false, message: "중복 아이디가 있습니다. 다시 확인해 주세요" };
    }
    if (form.loginPassword.trim().length < 6) {
      return { ok: false, message: "비밀번호는 6자리 이상 입력해 주세요." };
    }
    return { ok: true };
  };

  const saveDistributor = () => {
    if (!registerForm) {
      return;
    }
    const duplicated = distributors.some(
      (item) => item.loginId.toLowerCase() === registerForm.loginId.toLowerCase(),
    );
    const validated = validateCommon(registerForm, duplicated);
    if (!validated.ok) {
      window.alert(validated.message);
      return;
    }

    setDistributors((prev) => [...prev, registerForm]);
    setRegisterForm(null);
    setRegisterIdCheckMessage("");
  };

  const saveDistributorEdit = () => {
    if (!editForm || !editTarget) {
      return;
    }
    const duplicated = distributors.some(
      (item) =>
        item.id !== editTarget.id &&
        item.loginId.toLowerCase() === editForm.loginId.toLowerCase(),
    );
    const validated = validateCommon(editForm, duplicated);
    if (!validated.ok) {
      window.alert(validated.message);
      return;
    }

    setDistributors((prev) =>
      prev.map((item) => (item.id === editTarget.id ? editForm : item)),
    );
    setEditTarget(null);
    setEditForm(null);
    setEditIdCheckMessage("");
  };

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <strong>Smiletoon</strong>
          <span>유통사 정산 관리자 페이지</span>
        </div>

        <nav className="menu">
          <p className="menu-title">정산 관리</p>
          <button type="button" className="menu-item" onClick={() => router.push("/")}>
            유통사 정산 관리
          </button>
          <button type="button" className="menu-item active">
            유통사 관리
          </button>
        </nav>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="breadcrumbs">관리자 &gt; 정산 관리 &gt; 유통사 관리</p>
            <h1>유통사 관리</h1>
          </div>
          <div className="topbar-actions">
            <button type="button" className="primary-btn" onClick={openRegisterForm}>
              유통사 등록
            </button>
          </div>
        </header>

        {registerForm && (
          <section className="table-card">
            <div className="table-head">
              <h2>유통사 등록</h2>
              <p>*표시는 필수 데이터입니다.</p>
            </div>
            <div className="edit-grid">
              <label>
                * 유통사명
                <input
                  value={registerForm.name}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, name: e.target.value })
                  }
                />
              </label>
              <label>
                * 사업자 등록 번호
                <input
                  value={registerForm.businessNo}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, businessNo: e.target.value })
                  }
                />
              </label>
              <label>
                * 대표자 명
                <input
                  value={registerForm.ceoName}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, ceoName: e.target.value })
                  }
                />
              </label>
              <label>
                담당자 명
                <input
                  value={registerForm.managerName}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, managerName: e.target.value })
                  }
                />
              </label>
              <label>
                담당자 이메일
                <input
                  value={registerForm.managerEmail}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, managerEmail: e.target.value })
                  }
                />
              </label>
              <label>
                담당자 연락처
                <input
                  value={registerForm.managerPhone}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, managerPhone: e.target.value })
                  }
                />
              </label>
              <label>
                유통사 회사 주소
                <input
                  value={registerForm.address}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, address: e.target.value })
                  }
                />
              </label>
              <label>
                * 개별 접속관리자 ID
                <div className="inline-row">
                  <input
                    value={registerForm.loginId}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, loginId: e.target.value });
                      setRegisterIdCheckMessage("");
                    }}
                  />
                  <button
                    type="button"
                    className="ghost-btn small"
                    onClick={runRegisterDuplicateIdCheck}
                  >
                    중복 체크
                  </button>
                </div>
                {registerIdCheckMessage && (
                  <span
                    className={
                      registerIdCheckMessage.includes("중복")
                        ? "error-text"
                        : "ok-text"
                    }
                  >
                    {registerIdCheckMessage}
                  </span>
                )}
              </label>
              <label>
                * 개별 접속관리자 PW(6자리 이상)
                <input
                  value={registerForm.loginPassword}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      loginPassword: e.target.value,
                    })
                  }
                />
              </label>
              <label>
                정산 방식
                <select
                  value={registerForm.settlementType}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      settlementType: e.target.value as SettlementType,
                    })
                  }
                >
                  <option value="RS">RS</option>
                  <option value="MG">MG</option>
                  <option value="RS+MG">RS+MG</option>
                </select>
              </label>
              <label>
                정산 비율(%)
                <input
                  type="number"
                  value={registerForm.ratePercent}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      ratePercent: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label>
                정산 지급 은행
                <input
                  value={registerForm.bankName}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, bankName: e.target.value })
                  }
                />
              </label>
              <label>
                예금주 명
                <input
                  value={registerForm.accountOwner}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      accountOwner: e.target.value,
                    })
                  }
                />
              </label>
              <label>
                계좌번호
                <input
                  value={registerForm.accountNumber}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      accountNumber: e.target.value,
                    })
                  }
                />
              </label>
              <label>
                기타 메모
                <input
                  value={registerForm.memo}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, memo: e.target.value })
                  }
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  setRegisterForm(null);
                  setRegisterIdCheckMessage("");
                }}
              >
                취소
              </button>
              <button type="button" className="primary-btn" onClick={saveDistributor}>
                등록
              </button>
            </div>
          </section>
        )}

        {editTarget && editForm && (
          <section className="table-card">
            <div className="table-head">
              <h2>유통사 정보 수정</h2>
              <p>*표시는 필수 데이터입니다.</p>
            </div>
            <div className="edit-grid">
              <label>
                * 유통사명
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </label>
              <label>
                * 사업자 등록 번호
                <input
                  value={editForm.businessNo}
                  onChange={(e) =>
                    setEditForm({ ...editForm, businessNo: e.target.value })
                  }
                />
              </label>
              <label>
                * 대표자 명
                <input
                  value={editForm.ceoName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, ceoName: e.target.value })
                  }
                />
              </label>
              <label>
                담당자 명
                <input
                  value={editForm.managerName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, managerName: e.target.value })
                  }
                />
              </label>
              <label>
                담당자 이메일
                <input
                  value={editForm.managerEmail}
                  onChange={(e) =>
                    setEditForm({ ...editForm, managerEmail: e.target.value })
                  }
                />
              </label>
              <label>
                담당자 연락처
                <input
                  value={editForm.managerPhone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, managerPhone: e.target.value })
                  }
                />
              </label>
              <label>
                유통사 회사 주소
                <input
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </label>
              <label>
                * 개별 접속관리자 ID
                <div className="inline-row">
                  <input
                    value={editForm.loginId}
                    onChange={(e) => {
                      setEditForm({ ...editForm, loginId: e.target.value });
                      setEditIdCheckMessage("");
                    }}
                  />
                  <button
                    type="button"
                    className="ghost-btn small"
                    onClick={runEditDuplicateIdCheck}
                  >
                    중복 체크
                  </button>
                </div>
                {editIdCheckMessage && (
                  <span
                    className={
                      editIdCheckMessage.includes("중복") ? "error-text" : "ok-text"
                    }
                  >
                    {editIdCheckMessage}
                  </span>
                )}
              </label>
              <label>
                * 개별 접속관리자 PW(6자리 이상)
                <input
                  value={editForm.loginPassword}
                  onChange={(e) =>
                    setEditForm({ ...editForm, loginPassword: e.target.value })
                  }
                />
              </label>
              <label>
                정산 방식
                <select
                  value={editForm.settlementType}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      settlementType: e.target.value as SettlementType,
                    })
                  }
                >
                  <option value="RS">RS</option>
                  <option value="MG">MG</option>
                  <option value="RS+MG">RS+MG</option>
                </select>
              </label>
              <label>
                정산 비율(%)
                <input
                  type="number"
                  value={editForm.ratePercent}
                  onChange={(e) =>
                    setEditForm({ ...editForm, ratePercent: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                정산 지급 은행
                <input
                  value={editForm.bankName}
                  onChange={(e) => setEditForm({ ...editForm, bankName: e.target.value })}
                />
              </label>
              <label>
                예금주 명
                <input
                  value={editForm.accountOwner}
                  onChange={(e) =>
                    setEditForm({ ...editForm, accountOwner: e.target.value })
                  }
                />
              </label>
              <label>
                계좌번호
                <input
                  value={editForm.accountNumber}
                  onChange={(e) =>
                    setEditForm({ ...editForm, accountNumber: e.target.value })
                  }
                />
              </label>
              <label>
                기타 메모
                <input
                  value={editForm.memo}
                  onChange={(e) => setEditForm({ ...editForm, memo: e.target.value })}
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  setEditTarget(null);
                  setEditForm(null);
                  setEditIdCheckMessage("");
                }}
              >
                취소
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={saveDistributorEdit}
              >
                저장
              </button>
            </div>
          </section>
        )}

        <section className="table-card">
          <div className="table-head">
            <h2>등록된 유통사 리스트</h2>
            <p>총 {distributors.length}개 유통사</p>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>유통사명</th>
                  <th>사업자 등록 번호</th>
                  <th>대표자 명</th>
                  <th>정산 방식</th>
                  <th>정산 비율(%)</th>
                  <th>담당자 명</th>
                  <th>개별 접속관리자 ID</th>
                  <th>작업</th>
                </tr>
              </thead>
              <tbody>
                {distributors.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.businessNo}</td>
                    <td>{item.ceoName}</td>
                    <td>{item.settlementType}</td>
                    <td>{item.ratePercent}</td>
                    <td>{item.managerName || "-"}</td>
                    <td>{item.loginId}</td>
                    <td>
                      <button
                        type="button"
                        className="ghost-btn small"
                        onClick={() => openEditForm(item)}
                      >
                        수정
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

