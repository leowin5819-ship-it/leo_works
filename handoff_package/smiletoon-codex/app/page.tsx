"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type SettlementType = "RS" | "MG" | "RS+MG";
type SettlementStatus = "지급예정" | "지급완료" | "검수중" | "보류";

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

type MonthlySettlement = {
  id: string;
  distributorId: string;
  month: string;
  payoutAmount: number;
  status: SettlementStatus;
};

type WorkContribution = {
  settlementId: string;
  workTitle: string;
  contributionPercent: number;
};

type SettlementGranularity = "월별" | "일별";

type SettlementViewRow = {
  id: string;
  distributorId: string;
  period: string;
  payoutAmount: number;
  status: SettlementStatus;
  sourceSettlementId: string;
};

const DETAIL_PAGE_SIZE = 10;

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

const settlementsSeed: MonthlySettlement[] = [
  { id: "s1", distributorId: "d1", month: "2026-01", payoutAmount: 10000000, status: "지급완료" },
  { id: "s2", distributorId: "d1", month: "2026-02", payoutAmount: 12000000, status: "지급완료" },
  { id: "s3", distributorId: "d1", month: "2026-03", payoutAmount: 11500000, status: "지급예정" },
  { id: "s4", distributorId: "d1", month: "2026-04", payoutAmount: 9800000, status: "검수중" },
  { id: "s5", distributorId: "d2", month: "2026-03", payoutAmount: 15000000, status: "지급예정" },
  { id: "s6", distributorId: "d2", month: "2026-04", payoutAmount: 13600000, status: "검수중" },
  { id: "s7", distributorId: "d3", month: "2026-03", payoutAmount: 8000000, status: "보류" },
];

const toomicsWorks = [
  { title: "별빛연대기", percent: 30 },
  { title: "심야도서관", percent: 25 },
  { title: "유리정원", percent: 20 },
  { title: "네온러브", percent: 15 },
  { title: "블랙아웃", percent: 10 },
] as const;

const mantaWorks = Array.from({ length: 20 }, (_, index) => ({
  title: `만타작품 ${String(index + 1).padStart(2, "0")}`,
  percent: 5,
}));

const contributions: WorkContribution[] = [
  ...toomicsWorks.flatMap((work) => [
    { settlementId: "s1", workTitle: work.title, contributionPercent: work.percent },
    { settlementId: "s2", workTitle: work.title, contributionPercent: work.percent },
    { settlementId: "s3", workTitle: work.title, contributionPercent: work.percent },
    { settlementId: "s4", workTitle: work.title, contributionPercent: work.percent },
  ]),
  ...mantaWorks.flatMap((work) => [
    { settlementId: "s5", workTitle: work.title, contributionPercent: work.percent },
    { settlementId: "s6", workTitle: work.title, contributionPercent: work.percent },
  ]),
  { settlementId: "s7", workTitle: "달의항로", contributionPercent: 70 },
  { settlementId: "s7", workTitle: "푸른역광", contributionPercent: 30 },
];

const numberFormatter = new Intl.NumberFormat("ko-KR");

function money(value: number): string {
  return `₩${numberFormatter.format(value)}`;
}

function toCsv(filename: string, rows: string[][]): void {
  const csv = rows.map((line) => line.join(",")).join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function statusBadgeClass(status: SettlementStatus): string {
  if (status === "지급완료") return "badge badge-done";
  if (status === "지급예정") return "badge badge-scheduled";
  if (status === "검수중") return "badge badge-review";
  return "badge badge-hold";
}

function splitMonthlySettlementToDaily(item: MonthlySettlement): SettlementViewRow[] {
  const [yearText, monthText] = item.month.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const lastDay = new Date(year, month, 0).getDate();
  const days = Array.from({ length: lastDay }, (_, index) => index + 1);
  const base = Math.floor(item.payoutAmount / lastDay);
  let remainder = item.payoutAmount - (base * lastDay);

  return days.map((day, index) => {
    const carry = remainder > 0 ? 1 : 0;
    remainder = Math.max(0, remainder - carry);
    return {
      id: `${item.id}-d${index + 1}`,
      distributorId: item.distributorId,
      period: `${item.month}-${String(day).padStart(2, "0")}`,
      payoutAmount: base + carry,
      status: item.status,
      sourceSettlementId: item.id,
    };
  });
}

function monthToStartDate(monthValue: string): string {
  return `${monthValue}-01`;
}

function monthToEndDate(monthValue: string): string {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const lastDay = new Date(year, month, 0).getDate();
  return `${monthValue}-${String(lastDay).padStart(2, "0")}`;
}

export default function Home() {
  const router = useRouter();
  const now = new Date();
  const nowYear = now.getFullYear();
  const currentMonth = `${nowYear}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentMonthDayFrom = monthToStartDate(currentMonth);
  const currentMonthDayTo = monthToEndDate(currentMonth);
  const defaultMonthFrom = `${nowYear}-01`;
  const defaultMonthTo = `${nowYear}-12`;

  const [distributors, setDistributors] = useState(distributorsSeed);
  const [settlements, setSettlements] = useState(settlementsSeed);

  const [fromPeriod, setFromPeriod] = useState(defaultMonthFrom);
  const [toPeriod, setToPeriod] = useState(defaultMonthTo);
  const [nameKeyword, setNameKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<SettlementStatus | "전체">("전체");

  const [appliedFrom, setAppliedFrom] = useState(defaultMonthFrom);
  const [appliedTo, setAppliedTo] = useState(defaultMonthTo);
  const [appliedName, setAppliedName] = useState("");
  const [appliedStatus, setAppliedStatus] = useState<SettlementStatus | "전체">("전체");

  const [detailGranularity, setDetailGranularity] = useState<SettlementGranularity>("월별");
  const [detailFromPeriod, setDetailFromPeriod] = useState(defaultMonthFrom);
  const [detailToPeriod, setDetailToPeriod] = useState(defaultMonthTo);
  const [appliedDetailGranularity, setAppliedDetailGranularity] = useState<SettlementGranularity>("월별");
  const [appliedDetailFrom, setAppliedDetailFrom] = useState(defaultMonthFrom);
  const [appliedDetailTo, setAppliedDetailTo] = useState(defaultMonthTo);

  const [selectedDistributorId, setSelectedDistributorId] = useState<string>(distributors[0].id);
  const [selectedSettlementId, setSelectedSettlementId] = useState<string | null>(null);
  const [detailPage, setDetailPage] = useState(1);

  const [confirmTarget, setConfirmTarget] = useState<SettlementViewRow | null>(null);
  const [editTarget, setEditTarget] = useState<Distributor | null>(null);
  const [editForm, setEditForm] = useState<Distributor | null>(null);
  const [registerForm, setRegisterForm] = useState<Distributor | null>(null);
  const [idCheckMessage, setIdCheckMessage] = useState("");

  const viewRows = useMemo<SettlementViewRow[]>(() => {
    return settlements.map((item) => ({
      id: item.id,
      distributorId: item.distributorId,
      period: item.month,
      payoutAmount: item.payoutAmount,
      status: item.status,
      sourceSettlementId: item.id,
    }));
  }, [settlements]);

  const filteredSettlements = useMemo(() => {
    return viewRows.filter((item) => {
      const inRange = item.period >= appliedFrom && item.period <= appliedTo;
      const statusMatched = appliedStatus === "전체" || item.status === appliedStatus;
      const distributor = distributors.find((d) => d.id === item.distributorId);
      const nameMatched = !appliedName.trim() || distributor?.name.toLowerCase().includes(appliedName.trim().toLowerCase());
      return inRange && statusMatched && nameMatched;
    });
  }, [viewRows, appliedFrom, appliedTo, appliedStatus, appliedName, distributors]);

  const summary = useMemo(() => {
    const done = filteredSettlements.filter((item) => item.status === "지급완료").reduce((acc, item) => acc + item.payoutAmount, 0);
    const scheduled = filteredSettlements.filter((item) => item.status === "지급예정").reduce((acc, item) => acc + item.payoutAmount, 0);
    return { done, scheduled, total: done + scheduled };
  }, [filteredSettlements]);

  const distributorRows = useMemo(() => {
    return distributors
      .map((distributor) => {
        const rows = filteredSettlements.filter((item) => item.distributorId === distributor.id);
        if (rows.length === 0) {
          return null;
        }

        const done = rows.filter((item) => item.status === "지급완료").reduce((acc, item) => acc + item.payoutAmount, 0);
        const scheduled = rows.filter((item) => item.status === "지급예정").reduce((acc, item) => acc + item.payoutAmount, 0);
        return { distributor, done, scheduled, count: rows.length };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [distributors, filteredSettlements]);

  const selectedDistributor = distributors.find((item) => item.id === selectedDistributorId) ?? null;

  const selectedDistributorSettlements = useMemo(() => {
    if (!selectedDistributor) {
      return [] as SettlementViewRow[];
    }
    return filteredSettlements
      .filter((item) => item.distributorId === selectedDistributor.id)
      .sort((a, b) => (a.period < b.period ? 1 : -1));
  }, [filteredSettlements, selectedDistributor]);

  const detailRows = useMemo(() => {
    const baseRows =
      appliedDetailGranularity === "월별"
        ? selectedDistributorSettlements
        : selectedDistributorSettlements.flatMap((item) =>
            splitMonthlySettlementToDaily({
              id: item.sourceSettlementId,
              distributorId: item.distributorId,
              month: item.period.slice(0, 7),
              payoutAmount: item.payoutAmount,
              status: item.status,
            }),
          );

    return baseRows
      .filter((item) => item.period >= appliedDetailFrom && item.period <= appliedDetailTo)
      .sort((a, b) => (a.period < b.period ? 1 : -1));
  }, [selectedDistributorSettlements, appliedDetailGranularity, appliedDetailFrom, appliedDetailTo]);

  const selectedSettlement = useMemo(() => {
    if (detailRows.length === 0) {
      return null;
    }
    if (!selectedSettlementId) {
      return detailRows[0];
    }
    return detailRows.find((item) => item.id === selectedSettlementId) ?? detailRows[0];
  }, [detailRows, selectedSettlementId]);

  const selectedWorkRows = useMemo(() => {
    if (!selectedSettlement || !selectedDistributor) {
      return [] as Array<WorkContribution & { payout: number; settlementRateText: string }>;
    }

    const rows = contributions.filter((item) => item.settlementId === selectedSettlement.sourceSettlementId);
    return rows.map((item) => ({
      ...item,
      payout: Math.round((selectedSettlement.payoutAmount * item.contributionPercent) / 100),
      settlementRateText: `${selectedDistributor.settlementType} ${selectedDistributor.ratePercent}%`,
    }));
  }, [selectedSettlement, selectedDistributor]);

  const totalDetailPages = Math.max(1, Math.ceil(selectedWorkRows.length / DETAIL_PAGE_SIZE));
  const safeDetailPage = Math.min(detailPage, totalDetailPages);
  const pagedWorkRows = selectedWorkRows.slice((safeDetailPage - 1) * DETAIL_PAGE_SIZE, safeDetailPage * DETAIL_PAGE_SIZE);

  const contributionSum = selectedWorkRows.reduce((acc, row) => acc + row.contributionPercent, 0);
  const selectedWorkPayoutTotal = selectedWorkRows.reduce((acc, row) => acc + row.payout, 0);
  const selectedMonthlyPaidTotal = detailRows
    .filter((row) => row.status === "지급완료")
    .reduce((acc, row) => acc + row.payoutAmount, 0);
  const selectedMonthlyScheduledTotal = detailRows
    .filter((row) => row.status === "지급예정" || row.status === "검수중")
    .reduce((acc, row) => acc + row.payoutAmount, 0);
  const distributorDoneTotal = distributorRows.reduce((acc, row) => acc + row.done, 0);
  const distributorScheduledTotal = distributorRows.reduce((acc, row) => acc + row.scheduled, 0);

  const runSearch = () => {
    if (fromPeriod > toPeriod) {
      window.alert("시작 기간이 종료 기간보다 늦을 수 없습니다.");
      return;
    }
    setAppliedFrom(fromPeriod);
    setAppliedTo(toPeriod);
    setAppliedName(nameKeyword);
    setAppliedStatus(statusFilter);
    const nextDetailFrom = detailGranularity === "월별" ? fromPeriod : monthToStartDate(fromPeriod);
    const nextDetailTo = detailGranularity === "월별" ? toPeriod : monthToEndDate(toPeriod);
    setDetailFromPeriod(nextDetailFrom);
    setDetailToPeriod(nextDetailTo);
    setAppliedDetailGranularity(detailGranularity);
    setAppliedDetailFrom(nextDetailFrom);
    setAppliedDetailTo(nextDetailTo);
    setSelectedSettlementId(null);
    setDetailPage(1);
  };

  const resetSearch = () => {
    setFromPeriod(defaultMonthFrom);
    setToPeriod(defaultMonthTo);
    setNameKeyword("");
    setStatusFilter("전체");
    setAppliedFrom(defaultMonthFrom);
    setAppliedTo(defaultMonthTo);
    setAppliedName("");
    setAppliedStatus("전체");
    setDetailGranularity("월별");
    setDetailFromPeriod(defaultMonthFrom);
    setDetailToPeriod(defaultMonthTo);
    setAppliedDetailGranularity("월별");
    setAppliedDetailFrom(defaultMonthFrom);
    setAppliedDetailTo(defaultMonthTo);
    setSelectedSettlementId(null);
    setDetailPage(1);
  };

  const runDetailSearch = () => {
    if (detailFromPeriod > detailToPeriod) {
      window.alert("상세 시작 기간이 종료 기간보다 늦을 수 없습니다.");
      return;
    }
    setAppliedDetailGranularity(detailGranularity);
    setAppliedDetailFrom(detailFromPeriod);
    setAppliedDetailTo(detailToPeriod);
    setSelectedSettlementId(null);
    setDetailPage(1);
  };

  const resetDetailSearch = () => {
    if (detailGranularity === "월별") {
      setDetailFromPeriod(appliedFrom);
      setDetailToPeriod(appliedTo);
      setAppliedDetailFrom(appliedFrom);
      setAppliedDetailTo(appliedTo);
      setAppliedDetailGranularity("월별");
    } else {
      const nextFrom = monthToStartDate(appliedFrom);
      const nextTo = monthToEndDate(appliedTo);
      setDetailFromPeriod(nextFrom);
      setDetailToPeriod(nextTo);
      setAppliedDetailFrom(nextFrom);
      setAppliedDetailTo(nextTo);
      setAppliedDetailGranularity("일별");
    }
    setSelectedSettlementId(null);
    setDetailPage(1);
  };

  const exportSummary = () => {
    const rows = [
      ["유통사", "정산타입", "정산비율", "정산월", "상태", "정산금액"],
      ...filteredSettlements.map((item) => {
        const dist = distributors.find((d) => d.id === item.distributorId);
        return [dist?.name ?? "", dist?.settlementType ?? "", `${dist?.ratePercent ?? 0}%`, item.period, item.status, item.payoutAmount.toString()];
      }),
    ];
    toCsv(`유통사별통계_${appliedFrom}_${appliedTo}.csv`, rows);
  };

  const confirmMarkComplete = () => {
    if (!confirmTarget) {
      return;
    }

    setSettlements((prev) =>
      prev.map((item) =>
        item.id === confirmTarget.sourceSettlementId ? { ...item, status: "지급완료" } : item,
      ),
    );
    setConfirmTarget(null);
  };

  const openEditModal = (target: Distributor) => {
    setEditTarget(target);
    setEditForm({ ...target });
    setIdCheckMessage("");
  };

  const openRegisterModal = () => {
    const nextNumber = distributors.reduce((max, item) => {
      const match = item.id.match(/^d(\d+)$/);
      if (!match) {
        return max;
      }
      return Math.max(max, Number(match[1]));
    }, 0) + 1;
    setRegisterForm(createDistributorDraft(`d${nextNumber}`));
    setIdCheckMessage("");
  };

  const runDuplicateIdCheck = () => {
    if (!editForm || !editTarget) {
      return;
    }
    const duplicated = distributors.some((item) => item.id !== editTarget.id && item.loginId.toLowerCase() === editForm.loginId.toLowerCase());
    setIdCheckMessage(duplicated ? "중복 아이디가 있습니다. 다시 확인해 주세요" : "사용 가능한 아이디입니다.");
  };

  const saveDistributorEdit = () => {
    if (!editForm || !editTarget) {
      return;
    }

    const requiredValues = [
      editForm.name,
      editForm.businessNo,
      editForm.ceoName,
      editForm.loginId,
      editForm.loginPassword,
    ];
    if (requiredValues.some((value) => !value.trim())) {
      window.alert("* 필수값을 모두 입력해 주세요.");
      return;
    }

    const duplicateId = distributors.some((item) => item.id !== editTarget.id && item.loginId.toLowerCase() === editForm.loginId.toLowerCase());
    if (duplicateId) {
      window.alert("중복 아이디가 있습니다. 다시 확인해 주세요");
      return;
    }

    setDistributors((prev) => prev.map((item) => (item.id === editTarget.id ? editForm : item)));
    setEditTarget(null);
    setEditForm(null);
    setIdCheckMessage("");
  };

  const runRegisterDuplicateIdCheck = () => {
    if (!registerForm) {
      return;
    }
    const duplicated = distributors.some((item) => item.loginId.toLowerCase() === registerForm.loginId.toLowerCase());
    setIdCheckMessage(duplicated ? "중복 아이디가 있습니다. 다시 확인해 주세요" : "사용 가능한 아이디입니다.");
  };

  const saveDistributorRegister = () => {
    if (!registerForm) {
      return;
    }

    const requiredValues = [
      registerForm.name,
      registerForm.businessNo,
      registerForm.ceoName,
      registerForm.loginId,
      registerForm.loginPassword,
    ];
    if (requiredValues.some((value) => !value.trim())) {
      window.alert("* 필수값을 모두 입력해 주세요.");
      return;
    }

    const duplicateId = distributors.some((item) => item.loginId.toLowerCase() === registerForm.loginId.toLowerCase());
    if (duplicateId) {
      window.alert("중복 아이디가 있습니다. 다시 확인해 주세요");
      return;
    }

    if (registerForm.loginPassword.trim().length < 6) {
      window.alert("비밀번호는 6자리 이상 입력해 주세요.");
      return;
    }

    setDistributors((prev) => [...prev, registerForm]);
    setRegisterForm(null);
    setIdCheckMessage("");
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
          <button type="button" className="menu-item active">유통사 정산 관리</button>
          <button type="button" className="menu-item" onClick={() => router.push("/distributors")}>유통사 관리</button>
        </nav>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="breadcrumbs">관리자 &gt; 정산 관리 &gt; 유통사 정산 관리</p>
            <h1>유통사 정산 관리자 페이지</h1>
          </div>
          <div className="topbar-actions">
            <button type="button" className="primary-btn" onClick={openRegisterModal}>유통사 등록</button>
            <button type="button" className="ghost-btn" onClick={exportSummary}>엑셀 다운로드</button>
          </div>
        </header>

        <section className="guide-text">기본 날짜 검색 구간은 해당 연도 기준값으로 설정되어 있습니다.</section>

        <section className="filters main-filters">
          <label>
            조회 단위
            <input value="월별" readOnly aria-label="조회 단위 (고정)" />
          </label>
          <label>
            시작월
            <input
              type="month"
              value={fromPeriod}
              onChange={(e) => setFromPeriod(e.target.value)}
            />
          </label>
          <label>
            종료월
            <input
              type="month"
              value={toPeriod}
              onChange={(e) => setToPeriod(e.target.value)}
            />
          </label>
          <label>
            상태
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as SettlementStatus | "전체")}>
              <option value="전체">전체</option>
              <option value="지급예정">지급예정</option>
              <option value="지급완료">지급완료</option>
              <option value="검수중">검수중</option>
              <option value="보류">보류</option>
            </select>
          </label>
          <label>
            유통사명
            <input type="text" value={nameKeyword} placeholder="유통사명 검색" onChange={(e) => setNameKeyword(e.target.value)} />
          </label>
          <button type="button" className="ghost-btn" onClick={resetSearch}>초기화</button>
          <button type="button" className="primary-btn" onClick={runSearch}>검색</button>
        </section>

        <section className="stats-grid">
          <article className="stat-card card-done">
            <p>해당 기간에 유통사별 정산 지급 완료 금액 합계</p>
            <strong>{money(summary.done)}</strong>
          </article>
          <article className="stat-card card-scheduled">
            <p>해당 기간에 유통사별 정산 지급 예정 금액 합계</p>
            <strong>{money(summary.scheduled)}</strong>
          </article>
          <article className="stat-card">
            <p>해당 기간에 유통사별 정산 지급 예정 + 완료 금액 합계</p>
            <strong>{money(summary.total)}</strong>
          </article>
        </section>

        <section className="table-card">
          <div className="table-head">
            <h2>[유통사별 통계]</h2>
            <p>보기 클릭시 해당 유통사 월별 상세 통계가 노출됩니다.</p>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>유통사명</th>
                  <th>정산타입</th>
                  <th>정산비율</th>
                  <th>지급완료 합계</th>
                  <th>지급예정 합계</th>
                  <th>상세보기</th>
                </tr>
              </thead>
              <tbody>
                {distributorRows.map((row) => (
                  <tr key={row.distributor.id}>
                    <td>{row.distributor.name}</td>
                    <td>{row.distributor.settlementType}</td>
                    <td>{row.distributor.ratePercent}%</td>
                    <td>{money(row.done)}</td>
                    <td>{money(row.scheduled)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="ghost-btn small"
                          onClick={() => {
                            setSelectedDistributorId(row.distributor.id);
                            setSelectedSettlementId(null);
    setDetailPage(1);
                          }}
                        >
                          보기
                        </button>
                        <button type="button" className="ghost-btn small" onClick={() => openEditModal(row.distributor)}>수정</button>
                        <button
                          type="button"
                          className="ghost-btn small"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/external?distributorId=${row.distributor.id}`);
                          }}
                        >
                          개별 내역
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>합계</th>
                  <th>-</th>
                  <th>-</th>
                  <th>{money(distributorDoneTotal)}</th>
                  <th>{money(distributorScheduledTotal)}</th>
                  <th>-</th>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="table-card">
          <div className="table-head">
            <h2>[유통사 개별 상세 통계] {selectedDistributor ? `- ${selectedDistributor.name}` : ""}</h2>
            <p>
              [유통사별 통계] 이전 페이지에서 검색된 날짜 구간을 그대로 반영합니다.
              {" "}
              (조회 단위: {appliedDetailGranularity}, 검색 기간: {appliedDetailFrom} ~ {appliedDetailTo}, 유통사: {selectedDistributor?.name ?? "-"})
            </p>
          </div>
          <div className="tab-row">
            <button
              type="button"
              className={`tab-btn ${detailGranularity === "월별" ? "active" : ""}`}
              onClick={() => {
                setDetailGranularity("월별");
                setDetailFromPeriod(appliedFrom);
                setDetailToPeriod(appliedTo);
                setAppliedDetailGranularity("월별");
                setAppliedDetailFrom(appliedFrom);
                setAppliedDetailTo(appliedTo);
                setSelectedSettlementId(null);
                setDetailPage(1);
              }}
            >
              월별 통계
            </button>
            <button
              type="button"
              className={`tab-btn ${detailGranularity === "일별" ? "active" : ""}`}
              onClick={() => {
                setDetailGranularity("일별");
                setDetailFromPeriod(currentMonthDayFrom);
                setDetailToPeriod(currentMonthDayTo);
                setAppliedDetailGranularity("일별");
                setAppliedDetailFrom(currentMonthDayFrom);
                setAppliedDetailTo(currentMonthDayTo);
                setSelectedSettlementId(null);
                setDetailPage(1);
              }}
            >
              일별 통계
            </button>
          </div>
          <section className="filters detail-filters">
            <label>
              시작{detailGranularity === "월별" ? "월" : "일"}
              <input
                type={detailGranularity === "월별" ? "month" : "date"}
                value={detailFromPeriod}
                onChange={(e) => setDetailFromPeriod(e.target.value)}
              />
            </label>
            <label>
              종료{detailGranularity === "월별" ? "월" : "일"}
              <input
                type={detailGranularity === "월별" ? "month" : "date"}
                value={detailToPeriod}
                onChange={(e) => setDetailToPeriod(e.target.value)}
              />
            </label>
            <div className="filter-note">
              {detailGranularity === "월별"
                ? "월별 탭은 월 기준 정산/상태 변경을 관리합니다."
                : "일별 탭은 수집된 일자 데이터를 조회하며 상태는 변경할 수 없습니다."}
            </div>
            <button type="button" className="ghost-btn" onClick={resetDetailSearch}>초기화</button>
            <button type="button" className="primary-btn" onClick={runDetailSearch}>검색</button>
          </section>

          <div className="split-grid">
            <div className="split-pane split-pane-left">
              <p className="split-pane-title"> </p>
              <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{appliedDetailGranularity === "월별" ? "월별 정산 기간" : "일별 정산 기간"}</th>
                    <th>유통사 총 정산금액</th>
                    <th>지급예정 금액</th>
                    <th>상태</th>
                    <th>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {detailRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="muted">검색 조건에 맞는 상세 정산 데이터가 없습니다.</td>
                    </tr>
                  ) : (
                    detailRows.map((item) => (
                      <tr
                        key={item.id}
                        className={selectedSettlement?.id === item.id ? "selected-row" : ""}
                        onClick={() => {
                          setSelectedSettlementId(item.id);
                          setDetailPage(1);
                        }}
                      >
                        <td>{item.period}</td>
                        <td>{money(item.status === "지급완료" ? item.payoutAmount : 0)}</td>
                        <td>{money(item.status === "지급예정" || item.status === "검수중" ? item.payoutAmount : 0)}</td>
                        <td><span className={statusBadgeClass(item.status)}>{item.status}</span></td>
                        <td>
                          {appliedDetailGranularity === "월별" && item.status === "지급예정" ? (
                            <button
                              type="button"
                              className="primary-btn small"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmTarget(item);
                              }}
                            >
                              지급완료 처리
                            </button>
                          ) : appliedDetailGranularity === "일별" ? (
                            <span className="muted">일별 조회(변경불가)</span>
                          ) : (
                            <span className="muted">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <th>합계</th>
                    <th>{money(selectedMonthlyPaidTotal)}</th>
                    <th>{money(selectedMonthlyScheduledTotal)}</th>
                    <th>-</th>
                    <th>-</th>
                  </tr>
                </tfoot>
              </table>
              </div>
            </div>

            <div className="split-pane split-pane-right">
              <p className="split-pane-title">
                현재 선택: {selectedDistributor?.name ?? "-"} / {appliedDetailGranularity === "월별" ? "정산월" : "정산일"} {selectedSettlement?.period ?? "-"}
              </p>
              <div className="table-wrap detail-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>작품명</th>
                      <th>정산타입</th>
                      <th>비중</th>
                      <th>정산금액</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedWorkRows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="muted">좌측에서 정산 기간을 선택하면 작품별 상세가 표시됩니다.</td>
                      </tr>
                    ) : (
                      pagedWorkRows.map((work) => (
                        <tr key={`${work.settlementId}-${work.workTitle}`}>
                          <td>{work.workTitle}</td>
                          <td>{work.settlementRateText}</td>
                          <td>{work.contributionPercent}%</td>
                          <td>{money(work.payout)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>합계</th>
                      <th>-</th>
                      <th>{contributionSum}%</th>
                      <th>{money(selectedWorkPayoutTotal)}</th>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="detail-pager">
                <span>총 {selectedWorkRows.length}개 작품 / {safeDetailPage} / {totalDetailPages} 페이지</span>
                <div className="row-actions">
                  <button type="button" className="ghost-btn small" disabled={safeDetailPage <= 1} onClick={() => setDetailPage((prev) => Math.max(prev - 1, 1))}>이전</button>
                  <button type="button" className="ghost-btn small" disabled={safeDetailPage >= totalDetailPages} onClick={() => setDetailPage((prev) => Math.min(prev + 1, totalDetailPages))}>다음</button>
                </div>
              </div>
              <p className="formula-note">
                작품별 기여도에 따른 정산 금액이며, 기여도 합계는 100%가 되어야 합니다. (현재 {contributionSum}%)
              </p>
            </div>
          </div>
        </section>
      </main>

      {confirmTarget && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>정산 완료로 변경 하시겠습니까?</h3>
            <p>확인시 지급 예정 → 지급완료로 변경됩니다.</p>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => setConfirmTarget(null)}>취소</button>
              <button type="button" className="primary-btn" onClick={confirmMarkComplete}>확인</button>
            </div>
          </div>
        </div>
      )}

      {editTarget && editForm && (
        <div className="modal-backdrop">
          <div className="modal large">
            <h3>유통사 정보 수정</h3>
            <p>*표시는 필수 데이터입니다.</p>
            <div className="edit-grid">
              <label>* 유통사명
                <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </label>
              <label>* 사업자 등록 번호
                <input value={editForm.businessNo} onChange={(e) => setEditForm({ ...editForm, businessNo: e.target.value })} />
              </label>
              <label>* 대표자 명
                <input value={editForm.ceoName} onChange={(e) => setEditForm({ ...editForm, ceoName: e.target.value })} />
              </label>
              <label>담당자 명
                <input value={editForm.managerName} onChange={(e) => setEditForm({ ...editForm, managerName: e.target.value })} />
              </label>
              <label>담당자 이메일
                <input value={editForm.managerEmail} onChange={(e) => setEditForm({ ...editForm, managerEmail: e.target.value })} />
              </label>
              <label>담당자 연락처
                <input value={editForm.managerPhone} onChange={(e) => setEditForm({ ...editForm, managerPhone: e.target.value })} />
              </label>
              <label>유통사 회사 주소
                <input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
              </label>
              <label>* 개별 접속관리자 ID
                <div className="inline-row">
                  <input value={editForm.loginId} onChange={(e) => { setEditForm({ ...editForm, loginId: e.target.value }); setIdCheckMessage(""); }} />
                  <button type="button" className="ghost-btn small" onClick={runDuplicateIdCheck}>중복 체크</button>
                </div>
                {idCheckMessage && <span className={idCheckMessage.includes("중복") ? "error-text" : "ok-text"}>{idCheckMessage}</span>}
              </label>
              <label>* 개별 접속관리자 PW(6자리 이상)
                <input value={editForm.loginPassword} onChange={(e) => setEditForm({ ...editForm, loginPassword: e.target.value })} />
              </label>
              <label>정산 방식
                <select value={editForm.settlementType} onChange={(e) => setEditForm({ ...editForm, settlementType: e.target.value as SettlementType })}>
                  <option value="RS">RS</option>
                  <option value="MG">MG</option>
                  <option value="RS+MG">RS+MG</option>
                </select>
              </label>
              <label>정산 비율(%)
                <input type="number" value={editForm.ratePercent} onChange={(e) => setEditForm({ ...editForm, ratePercent: Number(e.target.value) })} />
              </label>
              <label>정산 지급 은행
                <input value={editForm.bankName} onChange={(e) => setEditForm({ ...editForm, bankName: e.target.value })} />
              </label>
              <label>예금주 명
                <input value={editForm.accountOwner} onChange={(e) => setEditForm({ ...editForm, accountOwner: e.target.value })} />
              </label>
              <label>계좌번호
                <input value={editForm.accountNumber} onChange={(e) => setEditForm({ ...editForm, accountNumber: e.target.value })} />
              </label>
              <label>기타 메모
                <input value={editForm.memo} onChange={(e) => setEditForm({ ...editForm, memo: e.target.value })} />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => { setEditTarget(null); setEditForm(null); }}>취소</button>
              <button type="button" className="primary-btn" onClick={saveDistributorEdit}>저장</button>
            </div>
          </div>
        </div>
      )}

      {registerForm && (
        <div className="modal-backdrop">
          <div className="modal large">
            <h3>유통사 정보 등록</h3>
            <p>*표시는 필수 데이터입니다.</p>
            <div className="edit-grid">
              <label>* 유통사명
                <input value={registerForm.name} onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })} />
              </label>
              <label>* 사업자 등록 번호
                <input value={registerForm.businessNo} onChange={(e) => setRegisterForm({ ...registerForm, businessNo: e.target.value })} />
              </label>
              <label>* 대표자 명
                <input value={registerForm.ceoName} onChange={(e) => setRegisterForm({ ...registerForm, ceoName: e.target.value })} />
              </label>
              <label>담당자 명
                <input value={registerForm.managerName} onChange={(e) => setRegisterForm({ ...registerForm, managerName: e.target.value })} />
              </label>
              <label>담당자 이메일
                <input value={registerForm.managerEmail} onChange={(e) => setRegisterForm({ ...registerForm, managerEmail: e.target.value })} />
              </label>
              <label>담당자 연락처
                <input value={registerForm.managerPhone} onChange={(e) => setRegisterForm({ ...registerForm, managerPhone: e.target.value })} />
              </label>
              <label>유통사 회사 주소
                <input value={registerForm.address} onChange={(e) => setRegisterForm({ ...registerForm, address: e.target.value })} />
              </label>
              <label>* 개별 접속관리자 ID
                <div className="inline-row">
                  <input value={registerForm.loginId} onChange={(e) => { setRegisterForm({ ...registerForm, loginId: e.target.value }); setIdCheckMessage(""); }} />
                  <button type="button" className="ghost-btn small" onClick={runRegisterDuplicateIdCheck}>중복 체크</button>
                </div>
                {idCheckMessage && <span className={idCheckMessage.includes("중복") ? "error-text" : "ok-text"}>{idCheckMessage}</span>}
              </label>
              <label>* 개별 접속관리자 PW(6자리 이상)
                <input value={registerForm.loginPassword} onChange={(e) => setRegisterForm({ ...registerForm, loginPassword: e.target.value })} />
              </label>
              <label>정산 방식
                <select value={registerForm.settlementType} onChange={(e) => setRegisterForm({ ...registerForm, settlementType: e.target.value as SettlementType })}>
                  <option value="RS">RS</option>
                  <option value="MG">MG</option>
                  <option value="RS+MG">RS+MG</option>
                </select>
              </label>
              <label>정산 비율(%)
                <input type="number" value={registerForm.ratePercent} onChange={(e) => setRegisterForm({ ...registerForm, ratePercent: Number(e.target.value) })} />
              </label>
              <label>정산 지급 은행
                <input value={registerForm.bankName} onChange={(e) => setRegisterForm({ ...registerForm, bankName: e.target.value })} />
              </label>
              <label>예금주 명
                <input value={registerForm.accountOwner} onChange={(e) => setRegisterForm({ ...registerForm, accountOwner: e.target.value })} />
              </label>
              <label>계좌번호
                <input value={registerForm.accountNumber} onChange={(e) => setRegisterForm({ ...registerForm, accountNumber: e.target.value })} />
              </label>
              <label>기타 메모
                <input value={registerForm.memo} onChange={(e) => setRegisterForm({ ...registerForm, memo: e.target.value })} />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => { setRegisterForm(null); setIdCheckMessage(""); }}>취소</button>
              <button type="button" className="primary-btn" onClick={saveDistributorRegister}>등록</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}





