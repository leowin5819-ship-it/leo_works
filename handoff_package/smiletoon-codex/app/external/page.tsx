"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type SettlementStatus = "지급예정" | "지급완료" | "검수중" | "보류";

type Distributor = {
  id: string;
  name: string;
  settlementType: "RS" | "MG" | "RS+MG";
  ratePercent: number;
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

const distributors: Distributor[] = [
  { id: "d1", name: "Toomics", settlementType: "RS", ratePercent: 20 },
  { id: "d2", name: "Manta", settlementType: "RS+MG", ratePercent: 18 },
  { id: "d3", name: "Lezhin", settlementType: "MG", ratePercent: 0 },
];

const settlements: MonthlySettlement[] = [
  { id: "s1", distributorId: "d1", month: "2026-01", payoutAmount: 10000000, status: "지급완료" },
  { id: "s2", distributorId: "d1", month: "2026-02", payoutAmount: 12000000, status: "지급완료" },
  { id: "s3", distributorId: "d1", month: "2026-03", payoutAmount: 11500000, status: "지급예정" },
  { id: "s5", distributorId: "d2", month: "2026-03", payoutAmount: 15000000, status: "지급예정" },
  { id: "s6", distributorId: "d2", month: "2026-04", payoutAmount: 13600000, status: "검수중" },
  { id: "s7", distributorId: "d3", month: "2026-03", payoutAmount: 8000000, status: "보류" },
];

const contributions: WorkContribution[] = [
  { settlementId: "s1", workTitle: "별빛연대기", contributionPercent: 40 },
  { settlementId: "s1", workTitle: "심야도서관", contributionPercent: 35 },
  { settlementId: "s1", workTitle: "유리정원", contributionPercent: 25 },
  { settlementId: "s2", workTitle: "별빛연대기", contributionPercent: 30 },
  { settlementId: "s2", workTitle: "심야도서관", contributionPercent: 45 },
  { settlementId: "s2", workTitle: "유리정원", contributionPercent: 25 },
  { settlementId: "s3", workTitle: "별빛연대기", contributionPercent: 50 },
  { settlementId: "s3", workTitle: "심야도서관", contributionPercent: 20 },
  { settlementId: "s3", workTitle: "유리정원", contributionPercent: 30 },
  { settlementId: "s5", workTitle: "네온러브", contributionPercent: 55 },
  { settlementId: "s5", workTitle: "블랙아웃", contributionPercent: 45 },
  { settlementId: "s6", workTitle: "네온러브", contributionPercent: 50 },
  { settlementId: "s6", workTitle: "블랙아웃", contributionPercent: 50 },
  { settlementId: "s7", workTitle: "달의항로", contributionPercent: 70 },
  { settlementId: "s7", workTitle: "푸른역광", contributionPercent: 30 },
];

const numberFormatter = new Intl.NumberFormat("ko-KR");

function money(value: number): string {
  return `₩${numberFormatter.format(value)}`;
}

function badge(status: SettlementStatus): string {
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

function monthToEndDate(monthValue: string): string {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const lastDay = new Date(year, month, 0).getDate();
  return `${monthValue}-${String(lastDay).padStart(2, "0")}`;
}

function ExternalSettlementPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const distributorId = searchParams.get("distributorId") ?? "d1";

  const distributor = distributors.find((item) => item.id === distributorId) ?? distributors[0];

  const now = new Date();
  const nowYear = now.getFullYear();
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}`;
  const defaultMonthFrom = `${nowYear}-01`;
  const defaultMonthTo = `${nowYear}-12`;
  const defaultDayFrom = `${prevMonth}-01`;
  const defaultDayTo = monthToEndDate(prevMonth);

  const [granularity, setGranularity] = useState<SettlementGranularity>("월별");
  const [fromPeriod, setFromPeriod] = useState(defaultMonthFrom);
  const [toPeriod, setToPeriod] = useState(defaultMonthTo);
  const [statusFilter, setStatusFilter] = useState<SettlementStatus | "전체">("전체");

  const [appliedGranularity, setAppliedGranularity] = useState<SettlementGranularity>("월별");
  const [appliedFrom, setAppliedFrom] = useState(defaultMonthFrom);
  const [appliedTo, setAppliedTo] = useState(defaultMonthTo);
  const [appliedStatus, setAppliedStatus] = useState<SettlementStatus | "전체">("전체");

  const viewRows = useMemo<SettlementViewRow[]>(() => {
    const distributorRows = settlements.filter((item) => item.distributorId === distributor.id);
    if (appliedGranularity === "월별") {
      return distributorRows.map((item) => ({
        id: item.id,
        distributorId: item.distributorId,
        period: item.month,
        payoutAmount: item.payoutAmount,
        status: item.status,
        sourceSettlementId: item.id,
      }));
    }
    return distributorRows.flatMap(splitMonthlySettlementToDaily);
  }, [distributor.id, appliedGranularity]);

  const monthlyRows = useMemo(() => {
    return viewRows
      .filter((item) => {
        const inRange = item.period >= appliedFrom && item.period <= appliedTo;
        const statusMatched = appliedStatus === "전체" || item.status === appliedStatus;
        return inRange && statusMatched;
      })
      .sort((a, b) => (a.period < b.period ? 1 : -1));
  }, [viewRows, appliedFrom, appliedTo, appliedStatus]);

  const [selectedSettlementId, setSelectedSettlementId] = useState<string | null>(null);

  const selectedSettlement = useMemo(() => {
    if (monthlyRows.length === 0) {
      return null;
    }

    if (!selectedSettlementId) {
      return monthlyRows[0];
    }

    return monthlyRows.find((row) => row.id === selectedSettlementId) ?? monthlyRows[0];
  }, [monthlyRows, selectedSettlementId]);

  const selectedWorkRows = useMemo(() => {
    if (!selectedSettlement) {
      return [] as Array<WorkContribution & { payoutAmount: number }>;
    }

    return contributions
      .filter((work) => work.settlementId === selectedSettlement.sourceSettlementId)
      .map((work) => ({
        ...work,
        payoutAmount: Math.round((selectedSettlement.payoutAmount * work.contributionPercent) / 100),
      }));
  }, [selectedSettlement]);

  const contributionSum = selectedWorkRows.reduce((acc, row) => acc + row.contributionPercent, 0);
  const detailPayoutSum = selectedWorkRows.reduce((acc, row) => acc + row.payoutAmount, 0);

  const paidTotal = monthlyRows
    .filter((row) => row.status === "지급완료")
    .reduce((acc, row) => acc + row.payoutAmount, 0);

  const scheduledTotal = monthlyRows
    .filter((row) => row.status !== "지급완료")
    .reduce((acc, row) => acc + row.payoutAmount, 0);

  const runSearch = () => {
    if (fromPeriod > toPeriod) {
      window.alert("시작 기간이 종료 기간보다 늦을 수 없습니다.");
      return;
    }
    setAppliedGranularity(granularity);
    setAppliedFrom(fromPeriod);
    setAppliedTo(toPeriod);
    setAppliedStatus(statusFilter);
    setSelectedSettlementId(null);
  };

  const resetSearch = () => {
    const nextFrom = granularity === "월별" ? defaultMonthFrom : defaultDayFrom;
    const nextTo = granularity === "월별" ? defaultMonthTo : defaultDayTo;
    setFromPeriod(nextFrom);
    setToPeriod(nextTo);
    setStatusFilter("전체");
    setAppliedGranularity(granularity);
    setAppliedFrom(nextFrom);
    setAppliedTo(nextTo);
    setAppliedStatus("전체");
    setSelectedSettlementId(null);
  };

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <strong>Smiletoon</strong>
          <span>외부사 정산 페이지</span>
        </div>
        <nav className="menu">
          <p className="menu-title">정산 조회</p>
          <button type="button" className="menu-item active">정산 내역</button>
        </nav>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="breadcrumbs">정산 관리 &gt; 유통사 정산 관리 &gt; 개별 내역</p>
            <h1>{distributor.name} 외부사 정산 내역</h1>
          </div>
          <div className="topbar-actions">
            <button type="button" className="ghost-btn" onClick={() => router.push("/")}>관리자 페이지로</button>
          </div>
        </header>

        <section className="guide-text">{appliedGranularity} 정산 내역에서 보기 클릭 시 작품별 기여도/정산금액 상세가 표시됩니다.</section>

        <section className="filters external-filters">
          <label>
            조회 단위
            <select
              value={granularity}
              onChange={(e) => {
                const next = e.target.value as SettlementGranularity;
                const nextFrom = next === "월별" ? defaultMonthFrom : defaultDayFrom;
                const nextTo = next === "월별" ? defaultMonthTo : defaultDayTo;
                setGranularity(next);
                setFromPeriod(nextFrom);
                setToPeriod(nextTo);
                setAppliedGranularity(next);
                setAppliedFrom(nextFrom);
                setAppliedTo(nextTo);
                setSelectedSettlementId(null);
              }}
            >
              <option value="월별">월별</option>
              <option value="일별">일별</option>
            </select>
          </label>
          <label>
            시작{granularity === "월별" ? "월" : "일"}
            <input
              type={granularity === "월별" ? "month" : "date"}
              value={fromPeriod}
              onChange={(e) => setFromPeriod(e.target.value)}
            />
          </label>
          <label>
            종료{granularity === "월별" ? "월" : "일"}
            <input
              type={granularity === "월별" ? "month" : "date"}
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
          <button type="button" className="ghost-btn" onClick={resetSearch}>초기화</button>
          <button type="button" className="primary-btn" onClick={runSearch}>검색</button>
        </section>

        <section className="stats-grid">
          <article className="stat-card card-done">
            <p>지급 완료 합계</p>
            <strong>{money(paidTotal)}</strong>
          </article>
          <article className="stat-card card-scheduled">
            <p>지급 예정 합계</p>
            <strong>{money(scheduledTotal)}</strong>
          </article>
          <article className="stat-card">
            <p>총 정산 합계</p>
            <strong>{money(paidTotal + scheduledTotal)}</strong>
          </article>
        </section>

        <section className="table-card">
          <div className="table-head">
            <h2>[유통사 개별 상세 통계] - {distributor.name}</h2>
            <p>
              조회 단위: {appliedGranularity}, 검색 기간: {appliedFrom} ~ {appliedTo}, 고정 요율: {distributor.settlementType} {distributor.ratePercent}%
            </p>
          </div>
          <div className="split-grid">
            <div className="split-pane split-pane-left">
              <p className="split-pane-title"> </p>
              <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{appliedGranularity === "월별" ? "정산월" : "정산일"}</th>
                    <th>유통사 총정산 금액</th>
                    <th>지급예정 금액</th>
                    <th>상태</th>
                    <th>작품상세</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="muted">검색 조건에 맞는 정산 데이터가 없습니다.</td>
                    </tr>
                  ) : (
                    monthlyRows.map((row) => {
                      const paidAmount = row.status === "지급완료" ? row.payoutAmount : 0;
                      const plannedAmount = row.status === "지급완료" ? 0 : row.payoutAmount;

                      return (
                        <tr
                          key={row.id}
                          className={selectedSettlement?.id === row.id ? "selected-row" : ""}
                          onClick={() => setSelectedSettlementId(row.id)}
                        >
                          <td>{row.period}</td>
                          <td>{money(paidAmount)}</td>
                          <td>{money(plannedAmount)}</td>
                          <td><span className={badge(row.status)}>{row.status}</span></td>
                          <td>
                            <button type="button" className="ghost-btn small" onClick={() => setSelectedSettlementId(row.id)}>보기</button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <th>합계</th>
                    <th>{money(paidTotal)}</th>
                    <th>{money(scheduledTotal)}</th>
                    <th>-</th>
                    <th>-</th>
                  </tr>
                </tfoot>
              </table>
              </div>
            </div>

            <div className="split-pane split-pane-right">
              <p className="split-pane-title">
                현재 선택: {appliedGranularity === "월별" ? "정산월" : "정산일"} {selectedSettlement?.period ?? "-"}
              </p>
              <div className="table-wrap detail-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>작품명</th>
                      <th>비중</th>
                      <th>정산타입</th>
                      <th>작품 정산금액</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedWorkRows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="muted">좌측에서 정산 기간을 선택하면 작품별 상세가 표시됩니다.</td>
                      </tr>
                    ) : (
                      selectedWorkRows.map((row) => (
                        <tr key={`${row.settlementId}-${row.workTitle}`}>
                          <td>{row.workTitle}</td>
                          <td>{row.contributionPercent}%</td>
                          <td>{distributor.settlementType}</td>
                          <td>{money(row.payoutAmount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>합계</th>
                      <th>{contributionSum}%</th>
                      <th>-</th>
                      <th>{money(detailPayoutSum)}</th>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function ExternalSettlementPage() {
  return (
    <Suspense fallback={<div className="content">로딩 중...</div>}>
      <ExternalSettlementPageContent />
    </Suspense>
  );
}
