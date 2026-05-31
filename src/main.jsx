import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import "./styles.css";

const DEFAULT_ROWS = 3;
const DEFAULT_COLS = 3;
const MIN_BOARD_SIZE = 2;
const MAX_BOARD_ROWS = 4;
const MAX_BOARD_COLS = 5;
const MIN_CLUE_CARDS = 30;
const DEFAULT_CLUE_CARDS = 80;
const REALTIME_EXACT_VALIDATION_SLOT_LIMIT = 12;
const UNIQUE_EXACT_VALIDATION_SLOT_LIMIT = 16;

let ROWS = DEFAULT_ROWS;
let COLS = DEFAULT_COLS;
let BOARD_SLOTS = createBoardSlots(ROWS, COLS);
let BOARD_PEOPLE = [];

const BASE_CLUE_CARDS = [
  clueCard("card-01", "线索 001", "邻居数量", "good", countScope("neighbors", "good", 2)),
  clueCard("card-02", "线索 002", "方向奇偶", "bad", parityScope(directionScope("down"), "good", "odd")),
  clueCard("card-03", "线索 003", "行间比较", "good", compareScopeCounts(rowScope(0), "good", rowScope(2), "good", "=")),
  clueCard("card-04", "线索 004", "边缘数量", "good", edgesCount("good", 6)),
  clueCard("card-05", "线索 005", "角落数量", "bad", cornersCount("bad", 1)),
  clueCard("card-06", "线索 006", "整行判断", "good", rowCount("good", "all")),
  clueCard("card-07", "线索 007", "列内数量", "bad", columnCount("bad", 1)),
  clueCard("card-08", "线索 008", "列内数量", "good", columnCount("good", 2)),
  clueCard("card-09", "线索 009", "行列比较", "good", compareScopeCounts("row", "good", "column", "good", ">")),
  clueCard("card-10", "线索 010", "列间比较", "bad", compareScopeCounts(columnScope(1), "bad", columnScope(2), "bad", "<")),
  clueCard("card-11", "线索 011", "行内奇偶", "good", parityScope("row", "bad", "odd")),
  clueCard("card-12", "线索 012", "列内奇偶", "bad", parityScope("column", "good", "even")),
  clueCard("card-13", "线索 013", "正交数量", "good", countScope("orthogonal", "bad", 1)),
  clueCard("card-14", "线索 014", "方向数量", "bad", countScope(directionScope("left"), "bad", 1)),
  clueCard("card-15", "线索 015", "方向数量", "good", countScope(directionScope("right"), "good", 1)),
  clueCard("card-16", "线索 016", "斜向奇偶", "good", parityScope("diagonal", "good", "odd")),
  clueCard("card-17", "线索 017", "中心数量", "bad", countScope("center", "bad", 1)),
  clueCard("card-18", "线索 018", "边角比较", "good", compareScopeCounts("edges", "good", "corners", "good", ">")),
  clueCard("card-19", "线索 019", "行内数量", "bad", rowCount("bad", 1)),
  clueCard("card-20", "线索 020", "指定行奇偶", "good", parityScope(rowScope(1), "good", "odd")),
  clueCard("card-21", "线索 021", "列间比较", "good", compareScopeCounts(columnScope(0), "good", columnScope(2), "good", ">=")),
  clueCard("card-22", "线索 022", "邻居数量", "good", countScope("neighbors", "bad", 2)),
  clueCard("card-23", "线索 023", "全局数量", "bad", countScope("all", "bad", 3)),
  clueCard("card-24", "线索 024", "范围比较", "good", compareScopeCounts("row", "bad", "neighbors", "bad", "<=")),
  clueCard("card-25", "线索 025", "方向数量", "good", countScope(directionScope("up"), "good", 1)),
  clueCard("card-26", "线索 026", "边缘奇偶", "bad", parityScope("edges", "bad", "even")),
  clueCard("card-27", "线索 027", "列内数量", "good", columnCount("bad", 1)),
  clueCard("card-28", "线索 028", "行列比较", "bad", compareScopeCounts(rowScope(0), "bad", columnScope(1), "bad", "=")),
  clueCard("card-29", "线索 029", "角落奇偶", "good", parityScope("corners", "good", "even")),
  clueCard("card-30", "线索 030", "斜向数量", "bad", countScope("diagonal", "bad", 1)),
];

const IDENTITY_CARDS = [
  identityCard("blank-good", "白板好人", "身份填充", "good"),
  identityCard("blank-bad", "白板坏人", "身份填充", "bad"),
];

const PERSON_NAMES = [
  "哪吒",
  "张飞",
  "小乔",
  "鲁班",
  "妲己",
  "关羽",
  "吕布",
  "花木兰",
  "诸葛亮",
  "曹操",
  "孙尚香",
  "司马懿",
  "貂蝉",
  "项羽",
  "虞姬",
  "李白",
  "武则天",
  "霍去病",
  "白起",
  "王昭君",
  "韩信",
  "赵云",
  "嬴政",
  "西施",
  "姜子牙",
  "钟馗",
  "程咬金",
  "周瑜",
  "黄月英",
  "李靖",
  "阿轲",
  "马超",
  "大乔",
  "刘备",
  "孙策",
  "甄姬",
  "典韦",
  "庄周",
  "杨玉环",
  "狄仁杰",
  "廉颇",
  "公孙离",
];

const CLUE_TAGS = [
  "数量",
  "奇偶",
  "比较",
  "方向",
  "行列",
  "边角",
  "邻居",
  "关系",
  "连通",
  "条件",
];

const DEFAULT_CUSTOM_FORM = {
  name: "自定义线索",
  role: "设计线索",
  verdict: "good",
  type: "identity",
  targetVerdict: "good",
  op: "=",
  count: "1",
  parity: "odd",
  compareOp: "=",
  leftVerdict: "good",
  rightVerdict: "bad",
  relation: "same",
  extremeMode: "most",
  conditionPredicateType: "count",
  conditionVerdict: "good",
  conditionOp: ">=",
  conditionCount: "1",
  conditionParity: "odd",
  consequencePredicateType: "count",
  consequenceVerdict: "bad",
  consequenceOp: "<=",
  consequenceCount: "1",
  consequenceParity: "even",
};

const SCOPE_PREFIXES = ["main", "left", "right", "a", "b", "c", "pair", "connected", "condition", "consequence"];
for (const prefix of SCOPE_PREFIXES) {
  DEFAULT_CUSTOM_FORM[`${prefix}ScopeKind`] = "personSelf";
  DEFAULT_CUSTOM_FORM[`${prefix}ScopeDirection`] = "right";
  DEFAULT_CUSTOM_FORM[`${prefix}ScopeRow`] = 0;
  DEFAULT_CUSTOM_FORM[`${prefix}ScopeCol`] = 0;
  DEFAULT_CUSTOM_FORM[`${prefix}ScopeSlotId`] = "slot-0";
  DEFAULT_CUSTOM_FORM[`${prefix}ScopeAnchorSlotId`] = "slot-0";
  DEFAULT_CUSTOM_FORM[`${prefix}ScopePersonId`] = "person-0";
}

const CLUE_TYPE_OPTIONS = [
  ["identity", "人物身份"],
  ["count", "数量"],
  ["parity", "奇偶"],
  ["compare", "比较"],
  ["majority", "多数"],
  ["exactOne", "恰好一个"],
  ["atLeastOne", "至少一个"],
  ["notAllSame", "不同阵营"],
  ["pair", "关系"],
  ["connected", "连通"],
  ["extremeNeighbors", "唯一极值"],
  ["ifThen", "条件线索"],
];

const DIFFICULTY_FILTERS = [
  ["all", "全部"],
  ["easy", "易"],
  ["medium", "中"],
  ["hard", "难"],
];

const SCOPE_OPTIONS = [
  ["personSelf", "某人本人"],
  ["personRow", "某人所在行"],
  ["personColumn", "某人所在列"],
  ["personNeighbors", "某人周围"],
  ["personOrthogonal", "某人正交相邻"],
  ["personDiagonal", "某人斜向相邻"],
  ["personDirection", "某人方向整条线"],
  ["personDirect", "某人方向相邻一格"],
  ["row", "本卡所在行"],
  ["column", "本卡所在列"],
  ["neighbors", "本卡周围"],
  ["orthogonal", "正交相邻"],
  ["diagonal", "斜向相邻"],
  ["direction", "方向整条线"],
  ["direct", "方向相邻一格"],
  ["absRow", "指定行"],
  ["absColumn", "指定列"],
  ["slot", "指定格"],
  ["commonNeighbors", "与指定格的共同邻居"],
  ["between", "与指定格之间"],
  ["corners", "四个角"],
  ["edges", "边缘格"],
  ["center", "中心格/区域"],
  ["all", "全局所有格"],
  ["cross", "中心十字"],
  ["mainDiagonal", "左上主斜线"],
  ["antiDiagonal", "右上副斜线"],
];

function App() {
  const [placements, setPlacements] = useState([]);
  const [activeCardId, setActiveCardId] = useState(null);
  const [log, setLog] = useState(["空白棋盘已生成。拖任意线索卡到任意可验证格开始。"]);
  const [exportText, setExportText] = useState("");
  const [customCards, setCustomCards] = useState([]);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customForm, setCustomForm] = useState(DEFAULT_CUSTOM_FORM);
  const [customError, setCustomError] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [boardRows, setBoardRows] = useState(DEFAULT_ROWS);
  const [boardCols, setBoardCols] = useState(DEFAULT_COLS);
  const [draftRows, setDraftRows] = useState(DEFAULT_ROWS);
  const [draftCols, setDraftCols] = useState(DEFAULT_COLS);
  const [clueCount, setClueCount] = useState(DEFAULT_CLUE_CARDS);
  const [draftClueCount, setDraftClueCount] = useState(DEFAULT_CLUE_CARDS);
  const [generationSeed, setGenerationSeed] = useState(() => createSeed());
  const [importedPeople, setImportedPeople] = useState(null);
  const deckRef = useRef(null);
  const importInputRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 80, tolerance: 6 } }),
  );

  const boardPeople = useMemo(
    () => importedPeople ?? buildBoardPeople(boardRows, boardCols, generationSeed),
    [boardRows, boardCols, generationSeed, importedPeople],
  );
  setActiveBoard(boardRows, boardCols, boardPeople);
  const clueCards = useMemo(() => buildClueCards(clueCount, generationSeed), [clueCount, generationSeed, boardRows, boardCols]);
  const performanceMode = BOARD_SLOTS.length > REALTIME_EXACT_VALIDATION_SLOT_LIMIT;
  const cardPool = useMemo(() => [...customCards, ...clueCards, ...IDENTITY_CARDS], [customCards, clueCards]);
  const validation = useMemo(() => validate(placements), [placements]);
  const candidates = useMemo(() => buildCandidateCards(placements, validation, cardPool), [placements, validation, cardPool]);
  const candidateMap = useMemo(() => new Map(candidates.map((item) => [item.cardId, item])), [candidates]);
  const visibleCards = useMemo(
    () => [...cardPool]
      .filter((card) => !card.importedRouteCard)
      .filter((card) => difficultyFilter === "all" || clueDifficulty(card.clueSpec).level === difficultyFilter)
      .sort((a, b) => compareCardsForDeck(a, b, candidateMap)),
    [cardPool, candidateMap, difficultyFilter],
  );
  const activeCard = activeCardId ? cardById(activeCardId, cardPool) : null;
  const activeCandidate = activeCard ? candidateMap.get(activeCard.id) : null;
  const legalTargets = useMemo(
    () => new Set(activeCard ? legalPlacementsForCard(activeCard, placements, validation).map((item) => item.slotId) : []),
    [activeCard, placements, validation],
  );

  useEffect(() => {
    deckRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [difficultyFilter, placements.length]);

  function pushLog(message) {
    setLog((items) => [message, ...items].slice(0, 10));
  }

  function reset() {
    const nextClueCount = normalizeClueCount(draftClueCount);
    const nextRows = normalizeBoardRows(draftRows);
    const nextCols = normalizeBoardCols(draftCols);
    setBoardRows(nextRows);
    setBoardCols(nextCols);
    setDraftRows(nextRows);
    setDraftCols(nextCols);
    setClueCount(nextClueCount);
    setDraftClueCount(nextClueCount);
    setGenerationSeed(createSeed());
    setImportedPeople(null);
    setCustomCards([]);
    setCustomModalOpen(false);
    setCustomError("");
    setDifficultyFilter("all");
    setPlacements([]);
    setActiveCardId(null);
    setExportText("");
    setLog([`空白棋盘已生成。本局为 ${nextRows}x${nextCols}，初始化 ${nextClueCount} 张线索卡 + 2 张白板身份卡。`]);
  }

  async function importPuzzleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      importPuzzleJson(text);
    } catch (error) {
      pushLog(`导入失败：${error.message}`);
    }
  }

  function importPuzzleJson(text) {
    let puzzle;
    try {
      puzzle = JSON.parse(text);
    } catch {
      throw new Error("JSON 格式不正确。");
    }

    const rows = normalizeBoardRows(puzzle.rows);
    const cols = normalizeBoardCols(puzzle.cols);
    if (!Array.isArray(puzzle.route) || puzzle.route.length === 0) {
      throw new Error("没有找到 route 构造路线。");
    }

    const people = normalizeImportedPeople(puzzle.people, rows, cols);
    setActiveBoard(rows, cols, people);
    const importedPlacements = normalizeImportedPlacements(puzzle.route);
    const importedCards = buildImportedCards(puzzle, importedPlacements);

    setBoardRows(rows);
    setBoardCols(cols);
    setDraftRows(rows);
    setDraftCols(cols);
    setClueCount(Math.max(MIN_CLUE_CARDS, Number.parseInt(puzzle.cards?.length ?? importedPlacements.length, 10) || MIN_CLUE_CARDS));
    setDraftClueCount(Math.max(MIN_CLUE_CARDS, Number.parseInt(puzzle.cards?.length ?? importedPlacements.length, 10) || MIN_CLUE_CARDS));
    setGenerationSeed(createSeed());
    setImportedPeople(people);
    setCustomCards(importedCards);
    setCustomModalOpen(false);
    setCustomError("");
    setDifficultyFilter("all");
    setPlacements(importedPlacements);
    setActiveCardId(null);
    setExportText(JSON.stringify(puzzle, null, 2));
    setLog([`已导入 ${rows}x${cols} 关卡，共 ${importedPlacements.length} 步。`]);
  }

  function addCustomCard() {
    let spec;
    try {
      spec = buildCustomClueSpec(customForm);
    } catch (error) {
      setCustomError(error.message);
      return;
    }
    const card = clueCard(
      `custom-${createSeed()}`,
      customForm.name.trim() || "自定义线索",
      customForm.role.trim() || "设计线索",
      customForm.verdict,
      spec,
      { custom: true, customRank: Date.now() },
    );
    const legalSlots = legalPlacementsForCard(card, placements, validation);
    if (legalSlots.length === 0) {
      setCustomError("这张自定义线索卡在当前局面下没有合法放置位置，或放下后不能继续推出下一格。");
      return;
    }
    setCustomCards((items) => [card, ...items]);
    setCustomModalOpen(false);
    setCustomError("");
    setExportText("");
    pushLog(`已新增自定义线索「${card.name}」，当前可放 ${legalSlots.length} 格，已置于卡池最前。`);
  }

  function undo() {
    setPlacements((items) => items.slice(0, -1));
    setExportText("");
    pushLog("撤销上一步。");
  }

  function tryPlace(cardId, slotId) {
    const card = cardById(cardId, cardPool);
    const legal = card ? legalPlacementsForCard(card, placements, validation) : [];
    const option = legal.find((item) => item.slotId === slotId);
    if (!card || !option) {
      pushLog("这张线索卡放到该格后不能形成合法下一步。");
      return;
    }

    const slot = slotById(slotId);
    const next = createPlacement(card, slotId, placements.length);
    setPlacements((items) => [...items, next]);
    setExportText("");
    pushLog(`${card.name} 放入 ${slotLabel(slot)}，身份为${verdictText(card.verdict)}，验证通过。`);
  }

  function autoNext() {
    const first = candidates[0];
    if (!first || first.legalSlots.length === 0) {
      pushLog("当前没有可自动放置的线索卡。");
      return;
    }
    tryPlace(first.cardId, first.legalSlots[0].slotId);
  }

  function autoFillRandom() {
    const result = randomAutoFillPlacements(placements, cardPool, seededRandom(createSeed()));
    if (result.placements.length === placements.length) {
      pushLog("随机自动填入没有找到可继续推进的路线。");
      return;
    }
    setPlacements(result.placements);
    setExportText("");
    pushLog(
      result.complete
        ? `已随机自动填满 ${result.placements.length - placements.length} 步，并保持唯一解。`
        : `已随机自动填入 ${result.placements.length - placements.length} 步，后续没有找到可继续推进的卡。`,
    );
  }

  function exportPuzzle() {
    const current = validate(placements, { exactUnique: true });
    if (!current.solved || !current.unique) {
      pushLog(`尚不能导出：需要放满 ${BOARD_SLOTS.length} 格，并保持唯一解。`);
      return;
    }
    const puzzle = {
      id: "card-cluse-manual-v2",
      rows: ROWS,
      cols: COLS,
      slots: BOARD_SLOTS,
      people: BOARD_PEOPLE,
      cards: placements.map((placement) => {
        const card = cardById(placement.cardId, cardPool);
        const slot = slotById(placement.slotId);
        const person = personBySlotId(placement.slotId);
        return {
          id: card.id,
          name: card.name,
          role: card.role,
          custom: Boolean(card.custom),
          person: person ? { id: person.id, name: person.name } : null,
          difficulty: clueDifficulty(card.clueSpec),
          step: placements.indexOf(placement) + 1,
          verdict: placement.verdict,
          row: slot.row,
          col: slot.col,
          clue: placement.text,
        };
      }),
      start: placements[0],
      route: placements,
      steps: buildExportSteps(placements, cardPool),
      verification: {
        unique: current.unique,
        stepwise: true,
        mode: "designer-controlled",
      },
    };
    setExportText(JSON.stringify(puzzle, null, 2));
    pushLog("已导出当前自主构造路线。");
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={({ active }) => setActiveCardId(active.id)}
      onDragCancel={() => setActiveCardId(null)}
      onDragEnd={({ active, over }) => {
        if (over) tryPlace(active.id, over.id);
        setActiveCardId(null);
      }}
    >
      <main className="app">
        <aside className="panel deck-panel top-deck">
          <PanelTitle title="可用卡池" count={`${visibleCards.length}/${cardPool.length}`} />
          <div className="difficulty-filter" aria-label="线索难度筛选">
            {DIFFICULTY_FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={difficultyFilter === value ? "active" : ""}
                onClick={() => setDifficultyFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="deck" ref={deckRef}>
            {cardPool.length === 0 ? (
              <p className="empty">当前没有能让验证器继续推进的卡。撤销一步或重新开局。</p>
            ) : visibleCards.length === 0 ? (
              <p className="empty">当前难度筛选下没有线索卡。</p>
            ) : (
              visibleCards.map((card) => {
                const candidate = candidateMap.get(card.id);
                return (
                  <ClueCard
                    key={card.id}
                    cards={cardPool}
                    candidate={candidate ?? inactiveCandidate(card, placements)}
                    disabled={!candidate}
                  />
                );
              })
            )}
          </div>
        </aside>

        <section className="workspace">
          <aside className="panel constructor-panel">
            <div>
              <h1>Card Cluse 自主构造器</h1>
              <p>
                {boardRows}x{boardCols} 白板，{clueCount} 张线索卡 + 2 张白板身份卡；
                {performanceMode ? "大棋盘实时判断冲突和可推格，唯一性留给精确验证。" : "验证器实时判断冲突、可推格和唯一性。"}
              </p>
            </div>
            <div className="toolbar">
              <label className="count-field compact">
                <span>行</span>
                <input
                  type="number"
                  min={MIN_BOARD_SIZE}
                  max={MAX_BOARD_ROWS}
                  step="1"
                  value={draftRows}
                  onChange={(event) => setDraftRows(event.target.value)}
                  onBlur={() => setDraftRows(normalizeBoardRows(draftRows))}
                />
              </label>
              <label className="count-field compact">
                <span>列</span>
                <input
                  type="number"
                  min={MIN_BOARD_SIZE}
                  max={MAX_BOARD_COLS}
                  step="1"
                  value={draftCols}
                  onChange={(event) => setDraftCols(event.target.value)}
                  onBlur={() => setDraftCols(normalizeBoardCols(draftCols))}
                />
              </label>
              <label className="count-field">
                <span>线索卡</span>
                <input
                  type="number"
                  min={MIN_CLUE_CARDS}
                  step="1"
                  value={draftClueCount}
                  onChange={(event) => setDraftClueCount(event.target.value)}
                  onBlur={() => setDraftClueCount(normalizeClueCount(draftClueCount))}
                />
              </label>
              <button onClick={reset}>重新创建</button>
              <button onClick={undo} disabled={placements.length === 0}>撤销</button>
              <button onClick={autoNext} disabled={candidates.length === 0}>自动下一张</button>
              <button onClick={autoFillRandom} disabled={performanceMode || validation.solved || candidates.length === 0}>一键自动填入</button>
              <button onClick={() => { setCustomModalOpen(true); setCustomError(""); }}>组装线索卡</button>
              <button onClick={() => importInputRef.current?.click()}>导入 JSON</button>
              <input ref={importInputRef} className="hidden-input" type="file" accept="application/json,.json" onChange={importPuzzleFile} />
              <button onClick={exportPuzzle} disabled={!validation.solved || (!validation.unique && !validation.approximate)}>导出 JSON</button>
            </div>
          </aside>

          <section className="layout">
          <section className="board-panel">
            <div className="stats">
              <Stat label="已放入" value={`${placements.length}/${BOARD_SLOTS.length}`} />
              <Stat label="可推格" value={validation.forced.length} />
              <Stat label="候选卡" value={candidates.length} />
              <Stat label="唯一解" value={validation.approximate ? "未精确" : validation.unique ? "是" : "否"} />
            </div>
            <div className="board" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
              {BOARD_SLOTS.map((slot) => {
                const placement = placements.find((item) => item.slotId === slot.id);
                const stepNumber = placement ? placements.findIndex((item) => item.id === placement.id) + 1 : null;
                const forced = validation.forced.find((item) => item.slotId === slot.id);
                return (
                  <BoardCell
                    key={slot.id}
                    slot={slot}
                    placement={placement}
                    forced={forced}
                    legal={legalTargets.has(slot.id)}
                    cards={cardPool}
                    person={personBySlotId(slot.id)}
                    stepNumber={stepNumber}
                  />
                );
              })}
            </div>
          </section>

          <aside className="panel side-panel">
            <PanelTitle title="构造路线" count={placements.length} />
            <ol className="route">
              {placements.map((placement) => {
                const card = cardById(placement.cardId, cardPool);
                return (
                  <li key={placement.id}>
                    <strong>{card.name}</strong> · {slotLabel(slotById(placement.slotId))} · {verdictText(card.verdict)}
                    <span>{placement.text}</span>
                  </li>
                );
              })}
            </ol>

            <PanelTitle title="验证日志" />
            <div className="logs">
              {log.map((item, index) => <p key={`${item}-${index}`}>{item}</p>)}
            </div>

            <PanelTitle title="输出" />
            <textarea value={exportText} readOnly placeholder={`完成 ${BOARD_SLOTS.length} 格且唯一后导出 JSON`} />
          </aside>
          </section>
        </section>
      </main>

      <DragOverlay>
        {activeCandidate ? <CluePreview candidate={activeCandidate} cards={cardPool} /> : null}
      </DragOverlay>

      {customModalOpen ? (
        <CustomClueModal
          form={customForm}
          setForm={setCustomForm}
          people={boardPeople}
          error={customError}
          onCancel={() => { setCustomModalOpen(false); setCustomError(""); }}
          onConfirm={addCustomCard}
        />
      ) : null}
    </DndContext>
  );
}

function ClueCard({ candidate, disabled, cards }) {
  const card = cardById(candidate.cardId, cards);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: candidate.cardId,
    disabled,
  });
  return (
    <article
      ref={setNodeRef}
      className={[
        "clue-card",
        card.reusable ? "identity-card" : "",
        card.custom ? "custom-card" : "",
        isDragging ? "dragging" : "",
        disabled ? "disabled" : "",
      ].filter(Boolean).join(" ")}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      {...attributes}
    >
      <CluePreview candidate={candidate} cards={cards} />
    </article>
  );
}

function CluePreview({ candidate, cards }) {
  const card = cardById(candidate.cardId, cards);
  const canPlace = candidate.legalSlots.length > 0;
  const difficulty = clueDifficulty(card.clueSpec);
  return (
    <>
      <strong>{card.name} · {verdictText(card.verdict)}</strong>
      <p>{renderPreviewClue(card.clueSpec, candidate.previewSlotId)}</p>
      <div className="card-meta">
        {card.custom ? <span className="custom-meta">自定义</span> : null}
        <span className={`difficulty ${difficulty.level}`}>{difficulty.label}</span>
        <span>{clueTypeText(card.clueSpec.type)}</span>
        <span>{card.role}</span>
        <span className={canPlace ? "ready" : "blocked"}>
          {canPlace ? `可放 ${candidate.legalSlots.length} 格` : "暂不可放"}
        </span>
      </div>
    </>
  );
}

function CustomClueModal({ form, setForm, error, onCancel, onConfirm }) {
  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const preview = customCluePreview(form);
  return (
    <div className="modal-backdrop">
      <section className="modal" role="dialog" aria-modal="true" aria-label="组装线索卡">
        <header className="modal-header">
          <div>
            <h2>组装线索卡</h2>
            <p>选择基础线索和参数，确认前会用验证器检查当前局面是否可放且能继续推理。</p>
          </div>
          <button type="button" onClick={onCancel}>关闭</button>
        </header>

        <div className="modal-grid">
          <label className="field">
            <span>线索名称</span>
            <input value={form.name} onChange={(event) => setField("name", event.target.value)} />
          </label>
          <label className="field">
            <span>线索标签</span>
            <input value={form.role} onChange={(event) => setField("role", event.target.value)} />
          </label>
          <label className="field">
            <span>身份</span>
            <select value={form.verdict} onChange={(event) => setField("verdict", event.target.value)}>
              <option value="good">好人</option>
              <option value="bad">坏人</option>
            </select>
          </label>
          <label className="field">
            <span>线索类型</span>
            <select value={form.type} onChange={(event) => setField("type", event.target.value)}>
              {CLUE_TYPE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        <section className="builder-section">
          <ClueBuilderFields form={form} setField={setField} />
        </section>

        <div className={preview.error ? "preview-box error" : "preview-box"}>
          <strong>预览</strong>
          <p>{preview.text}</p>
        </div>

        {error ? <p className="form-error">{error}</p> : null}

        <footer className="modal-actions">
          <button type="button" onClick={() => setForm(DEFAULT_CUSTOM_FORM)}>重置</button>
          <button type="button" onClick={onCancel}>取消</button>
          <button type="button" className="primary" onClick={onConfirm}>确认新增到卡池最前</button>
        </footer>
      </section>
    </div>
  );
}

function ClueBuilderFields({ form, setField }) {
  if (form.type === "identity") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="main" label="人物" personOnly />
        <VerdictField form={form} setField={setField} name="targetVerdict" label="该人物身份" />
      </>
    );
  }
  if (form.type === "count") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="main" label="统计范围" />
        <VerdictField form={form} setField={setField} name="targetVerdict" label="统计身份" />
        <OperatorField form={form} setField={setField} name="op" label="数量关系" />
        <CountField form={form} setField={setField} name="count" label="数量" allowAll />
      </>
    );
  }
  if (form.type === "parity") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="main" label="统计范围" />
        <VerdictField form={form} setField={setField} name="targetVerdict" label="统计身份" />
        <ParityField form={form} setField={setField} name="parity" label="奇偶" />
      </>
    );
  }
  if (form.type === "compare") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="left" label="左侧范围" />
        <VerdictField form={form} setField={setField} name="leftVerdict" label="左侧身份" />
        <OperatorField form={form} setField={setField} name="compareOp" label="比较关系" />
        <ScopeFields form={form} setField={setField} prefix="right" label="右侧范围" />
        <VerdictField form={form} setField={setField} name="rightVerdict" label="右侧身份" />
      </>
    );
  }
  if (form.type === "majority") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="main" label="判断范围" />
        <VerdictField form={form} setField={setField} name="targetVerdict" label="更多的一方" />
      </>
    );
  }
  if (form.type === "exactOne" || form.type === "atLeastOne" || form.type === "notAllSame") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="a" label="范围一" />
        <ScopeFields form={form} setField={setField} prefix="b" label="范围二" />
        <ScopeFields form={form} setField={setField} prefix="c" label="范围三" />
        {form.type === "notAllSame" ? null : <VerdictField form={form} setField={setField} name="targetVerdict" label="目标身份" />}
      </>
    );
  }
  if (form.type === "pair") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="pair" label="关系对象" singlePreferred />
        <label className="field">
          <span>关系</span>
          <select value={form.relation} onChange={(event) => setField("relation", event.target.value)}>
            <option value="same">与本卡身份相同</option>
            <option value="different">与本卡身份不同</option>
            <option value="xorGood">两者恰好一个是好人</option>
          </select>
        </label>
      </>
    );
  }
  if (form.type === "connected") {
    return (
      <>
        <ScopeFields form={form} setField={setField} prefix="connected" label="连通范围" />
        <VerdictField form={form} setField={setField} name="targetVerdict" label="连通身份" />
      </>
    );
  }
  if (form.type === "extremeNeighbors") {
    return (
      <>
        <VerdictField form={form} setField={setField} name="targetVerdict" label="邻居身份" />
        <label className="field">
          <span>极值</span>
          <select value={form.extremeMode} onChange={(event) => setField("extremeMode", event.target.value)}>
            <option value="most">唯一最多</option>
            <option value="least">唯一最少</option>
          </select>
        </label>
      </>
    );
  }
  if (form.type === "ifThen") {
    return (
      <>
        <SimplePredicateFields form={form} setField={setField} prefix="condition" label="如果" />
        <SimplePredicateFields form={form} setField={setField} prefix="consequence" label="那么" />
      </>
    );
  }
  return null;
}

function SimplePredicateFields({ form, setField, prefix, label }) {
  const typeName = `${prefix}PredicateType`;
  const predicateType = form[typeName];
  return (
    <div className="predicate-group">
      <h3>{label}</h3>
      <label className="field">
        <span>判断类型</span>
        <select value={predicateType} onChange={(event) => setField(typeName, event.target.value)}>
          <option value="count">数量</option>
          <option value="parity">奇偶</option>
        </select>
      </label>
      <ScopeFields form={form} setField={setField} prefix={prefix} label="判断范围" />
      <VerdictField form={form} setField={setField} name={`${prefix}Verdict`} label="判断身份" />
      {predicateType === "count" ? (
        <>
          <OperatorField form={form} setField={setField} name={`${prefix}Op`} label="数量关系" />
          <CountField form={form} setField={setField} name={`${prefix}Count`} label="数量" />
        </>
      ) : (
        <ParityField form={form} setField={setField} name={`${prefix}Parity`} label="奇偶" />
      )}
    </div>
  );
}

function ScopeFields({ form, setField, prefix, label, singlePreferred = false, personOnly = false }) {
  const kindName = `${prefix}ScopeKind`;
  const kind = form[kindName];
  const effectiveKind = personOnly ? "personSelf" : kind;
  const options = personOnly
    ? SCOPE_OPTIONS.filter(([value]) => value === "personSelf")
    : singlePreferred
    ? SCOPE_OPTIONS.filter(([value]) => ["personSelf", "direct", "slot", "center"].includes(value))
    : SCOPE_OPTIONS;
  const usesPerson = effectiveKind.startsWith("person");
  return (
    <div className="scope-group">
      <label className="field">
        <span>{label}</span>
        <select value={effectiveKind} onChange={(event) => setField(kindName, event.target.value)}>
          {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
      {usesPerson ? (
        <label className="field compact-field">
          <span>人物</span>
          <select value={form[`${prefix}ScopePersonId`]} onChange={(event) => setField(`${prefix}ScopePersonId`, event.target.value)}>
            {BOARD_PEOPLE.map((person) => (
              <option key={person.id} value={person.id}>{person.name} · {slotLabel(slotById(person.slotId))}</option>
            ))}
          </select>
        </label>
      ) : null}
      {effectiveKind === "absRow" ? (
        <label className="field compact-field">
          <span>行</span>
          <select value={form[`${prefix}ScopeRow`]} onChange={(event) => setField(`${prefix}ScopeRow`, Number(event.target.value))}>
            {Array.from({ length: ROWS }, (_, row) => <option key={row} value={row}>第 {row + 1} 行</option>)}
          </select>
        </label>
      ) : null}
      {effectiveKind === "absColumn" ? (
        <label className="field compact-field">
          <span>列</span>
          <select value={form[`${prefix}ScopeCol`]} onChange={(event) => setField(`${prefix}ScopeCol`, Number(event.target.value))}>
            {Array.from({ length: COLS }, (_, col) => <option key={col} value={col}>{String.fromCharCode(65 + col)} 列</option>)}
          </select>
        </label>
      ) : null}
      {["slot", "commonNeighbors", "between"].includes(effectiveKind) ? (
        <label className="field compact-field">
          <span>{effectiveKind === "slot" ? "格子" : "指定格"}</span>
          <select value={form[`${prefix}ScopeSlotId`]} onChange={(event) => {
            setField(`${prefix}ScopeSlotId`, event.target.value);
            setField(`${prefix}ScopeAnchorSlotId`, event.target.value);
          }}>
            {BOARD_SLOTS.map((slot) => <option key={slot.id} value={slot.id}>{slotLabel(slot)}</option>)}
          </select>
        </label>
      ) : null}
      {["direction", "direct", "personDirection", "personDirect"].includes(effectiveKind) ? (
        <label className="field compact-field">
          <span>方向</span>
          <select value={form[`${prefix}ScopeDirection`]} onChange={(event) => setField(`${prefix}ScopeDirection`, event.target.value)}>
            <option value="up">正上方</option>
            <option value="down">正下方</option>
            <option value="left">正左方</option>
            <option value="right">正右方</option>
          </select>
        </label>
      ) : null}
    </div>
  );
}

function VerdictField({ form, setField, name, label }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={form[name]} onChange={(event) => setField(name, event.target.value)}>
        <option value="good">好人</option>
        <option value="bad">坏人</option>
      </select>
    </label>
  );
}

function OperatorField({ form, setField, name, label }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={form[name]} onChange={(event) => setField(name, event.target.value)}>
        <option value="=">等于</option>
        <option value=">">大于</option>
        <option value="<">小于</option>
        <option value=">=">不少于</option>
        <option value="<=">不多于</option>
      </select>
    </label>
  );
}

function CountField({ form, setField, name, label, allowAll = false }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={form[name]}
        onChange={(event) => setField(name, event.target.value)}
        placeholder={allowAll ? "数字或 all" : "数字"}
      />
    </label>
  );
}

function ParityField({ form, setField, name, label }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={form[name]} onChange={(event) => setField(name, event.target.value)}>
        <option value="odd">奇数</option>
        <option value="even">偶数</option>
      </select>
    </label>
  );
}

function BoardCell({ slot, placement, forced, legal, cards, person, stepNumber }) {
  const { setNodeRef, isOver } = useDroppable({ id: slot.id });
  const card = placement ? cardById(placement.cardId, cards) : null;
  const status = placement ? "placed" : forced ? forced.verdict : "";
  const title = person?.name ?? (card ? card.name : "空白格子");
  return (
    <article
      ref={setNodeRef}
      className={[
        "cell",
        placement ? "placed" : "",
        forced ? "forced" : "",
        legal ? "legal" : "",
        isOver ? "over" : "",
        status,
      ].filter(Boolean).join(" ")}
    >
      {placement ? <span className="step-marker">#{stepNumber}</span> : null}
      <h3>{title}</h3>
      <span className="cell-pos">{slotLabel(slot)}{card ? ` · 线索卡：${card.name}` : ""}</span>
      {placement ? (
        <span className={`badge ${card.verdict}`}>已放入 · {verdictText(card.verdict)}</span>
      ) : forced ? (
        <span className={`badge ${forced.verdict}`}>可推断 · {verdictText(forced.verdict)}</span>
      ) : legal ? (
        <span className="badge target">可放入</span>
      ) : (
        <span className="badge muted">等待验证</span>
      )}
      <p>{card ? placement.text : "人物已固定。拖入一张不会冲突并能继续推理的线索卡"}</p>
    </article>
  );
}

function PanelTitle({ title, count }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      {count !== undefined ? <span>{count}</span> : null}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function buildCandidateCards(placements, validation, cards) {
  const usedCards = new Set(placements.map((item) => item.cardId));
  return cards
    .filter((card) => !card.importedRouteCard)
    .filter((card) => card.reusable || !usedCards.has(card.id))
    .map((card) => {
      const legalSlots = legalPlacementsForCard(card, placements, validation);
      return {
        cardId: card.id,
        legalSlots,
        previewSlotId: legalSlots[0]?.slotId ?? BOARD_SLOTS[0].id,
      };
    })
    .filter((item) => item.legalSlots.length > 0);
}

function createPlacement(card, slotId, stepIndex) {
  return {
    id: `${card.id}:${slotId}:${stepIndex}`,
    cardId: card.id,
    slotId,
    verdict: card.verdict,
    clue: instantiateClue(card.clueSpec, slotId),
    text: renderClue(card.clueSpec, slotId),
  };
}

function normalizeImportedPeople(people, rows, cols) {
  const slots = createBoardSlots(rows, cols);
  if (!Array.isArray(people) || people.length === 0) {
    return createBoardPeople(rows, cols, createSeed());
  }
  const bySlot = new Map(people.map((person) => [person.slotId, person]));
  return slots.map((slot, index) => {
    const source = bySlot.get(slot.id) ?? people[index];
    return {
      id: source?.id ?? `person-${index}`,
      name: source?.name ?? PERSON_NAMES[index % PERSON_NAMES.length],
      slotId: slot.id,
      row: slot.row,
      col: slot.col,
    };
  });
}

function normalizeImportedPlacements(route) {
  return route.map((item, index) => {
    if (!item.cardId || !slotById(item.slotId)) {
      throw new Error(`第 ${index + 1} 步缺少有效卡片或格子。`);
    }
    if (!["good", "bad"].includes(item.verdict)) {
      throw new Error(`第 ${index + 1} 步缺少有效身份。`);
    }
    if (!item.clue || typeof item.clue !== "object") {
      throw new Error(`第 ${index + 1} 步缺少结构化 clue。`);
    }
    return {
      id: item.id ?? `${item.cardId}:${item.slotId}:${index}`,
      cardId: item.cardId,
      slotId: item.slotId,
      verdict: item.verdict,
      clue: item.clue,
      text: item.text ?? "导入线索",
    };
  });
}

function buildImportedCards(puzzle, placements) {
  const exportedCards = new Map((puzzle.cards ?? []).map((card) => [card.id, card]));
  return placements
    .filter((placement, index, items) => items.findIndex((item) => item.cardId === placement.cardId) === index)
    .map((placement, index) => {
      const source = exportedCards.get(placement.cardId);
      return clueCard(
        placement.cardId,
        source?.name ?? `导入线索 ${String(index + 1).padStart(3, "0")}`,
        source?.role ?? "导入路线",
        placement.verdict,
        { type: "blank" },
        {
          custom: Boolean(source?.custom),
          importedRouteCard: true,
          customRank: Date.now() + index,
        },
      );
    });
}

function randomAutoFillPlacements(startPlacements, cards, random) {
  let best = startPlacements;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const draft = startPlacements.map((placement) => ({ ...placement }));
    while (draft.length < BOARD_SLOTS.length) {
      const current = validate(draft);
      if (!current.consistent) break;
      const candidates = buildCandidateCards(draft, current, cards);
      const options = candidatePlacementOptions(candidates, cards);
      if (options.length === 0) break;
      const preferred = options.filter((option) => !cardById(option.cardId, cards)?.reusable);
      const option = randomPick(preferred.length > 0 ? preferred : options, random);
      const card = cardById(option.cardId, cards);
      draft.push(createPlacement(card, option.slotId, draft.length));
    }

    const result = validate(draft);
    if (draft.length > best.length && result.consistent) best = draft;
    if (result.solved && result.unique) {
      return { placements: draft, complete: true };
    }
  }
  return { placements: best, complete: validate(best).solved && validate(best).unique };
}

function candidatePlacementOptions(candidates, cards) {
  return candidates.flatMap((candidate) => {
    const card = cardById(candidate.cardId, cards);
    return candidate.legalSlots.map((slot) => ({
      cardId: candidate.cardId,
      slotId: slot.slotId,
      reusable: Boolean(card?.reusable),
    }));
  });
}

function buildExportSteps(placements, cards) {
  return placements.map((placement, index) => {
    const card = cardById(placement.cardId, cards);
    const slot = slotById(placement.slotId);
    const person = personBySlotId(placement.slotId);
    const sourcePlacements = hintSourcePlacements(placements.slice(0, index), placement, card);
    return {
      step: index + 1,
      cardId: placement.cardId,
      slotId: placement.slotId,
      verdict: placement.verdict,
      row: slot.row,
      col: slot.col,
      card: {
        name: card.name,
        role: card.role,
        custom: Boolean(card.custom),
      },
      person: person ? { id: person.id, name: person.name } : null,
      difficulty: clueDifficulty(card.clueSpec),
      clue: placement.clue,
      text: placement.text,
      hints: {
        level1: buildLevelOneHint(sourcePlacements, placement, card, index, cards),
        level2: buildLevelTwoHint(placement, card),
      },
    };
  });
}

function buildLevelOneHint(sourcePlacements, placement, card, index, cards) {
  if (index === 0) {
    return {
      type: "starter",
      sourceCards: [],
      text: "这是设计路线的起点，开局直接给出这张卡的位置和身份。",
    };
  }
  if (card.reusable) {
    return {
      type: "identity-fill",
      sourceCards: [],
      text: "这是白板身份填充卡，只固定该格身份，不依赖额外线索推断。",
    };
  }
  return {
    type: "joint-inference",
    sourceCards: sourcePlacements.map((item) => stepCardSummary(item, cards)),
    text: sourcePlacements.length > 0
      ? `可由 ${sourcePlacements.map((item) => stepCardSummary(item, cards).label).join("、")} 联合推断出下一格。`
      : "可由当前已放入的线索集合推断出下一格。",
  };
}

function buildLevelTwoHint(placement, card) {
  return {
    type: "direct-answer",
    cardId: placement.cardId,
    slotId: placement.slotId,
    verdict: placement.verdict,
    text: `将「${card.name}」放入${slotLabel(slotById(placement.slotId))}，身份为${verdictText(placement.verdict)}。`,
  };
}

function stepCardSummary(placement, cards) {
  const card = cardById(placement.cardId, cards);
  const slot = slotById(placement.slotId);
  const step = placementStepNumber(placement);
  return {
    step,
    cardId: placement.cardId,
    slotId: placement.slotId,
    name: card?.name,
    label: `第 ${step} 步 ${card?.name ?? placement.cardId}（${slotLabel(slot)}）`,
  };
}

function placementStepNumber(placement) {
  const parts = placement.id.split(":");
  return Number.parseInt(parts[parts.length - 1], 10) + 1;
}

function hintSourcePlacements(previousPlacements, targetPlacement, card) {
  if (previousPlacements.length === 0 || card.reusable) return [];
  if (BOARD_SLOTS.length > 12) return previousPlacements;
  const maxSize = Math.min(3, previousPlacements.length);
  for (let size = 1; size <= maxSize; size += 1) {
    const found = findPlacementCombination(previousPlacements, size, (items) => subsetForcesPlacement(items, targetPlacement));
    if (found) return found;
  }
  return previousPlacements;
}

function findPlacementCombination(items, size, predicate, start = 0, picked = []) {
  if (picked.length === size) return predicate(picked) ? [...picked] : null;
  for (let index = start; index <= items.length - (size - picked.length); index += 1) {
    picked.push(items[index]);
    const found = findPlacementCombination(items, size, predicate, index + 1, picked);
    if (found) return found;
    picked.pop();
  }
  return null;
}

function subsetForcesPlacement(sourcePlacements, targetPlacement) {
  const known = new Map(sourcePlacements.map((item) => [item.slotId, item.verdict]));
  const clues = sourcePlacements.map((item) => item.clue);
  const state = findForced(known, clues);
  return state.consistent && state.forced.some((item) => item.slotId === targetPlacement.slotId && item.verdict === targetPlacement.verdict);
}

function inactiveCandidate(card, placements) {
  const previewSlotId =
    placements.find((item) => item.cardId === card.id)?.slotId ?? previewSlotIdForCard(card) ?? BOARD_SLOTS[0].id;
  return {
    cardId: card.id,
    legalSlots: [],
    previewSlotId,
  };
}

function previewSlotIdForCard(card) {
  return BOARD_SLOTS.find((slot) => isStructurallyUsefulClue(instantiateClue(card.clueSpec, slot.id)))?.id;
}

function customCluePreview(form) {
  try {
    const spec = buildCustomClueSpec(form);
    return {
      text: `${form.name.trim() || "自定义线索"} · ${verdictText(form.verdict)}：${renderPreviewClue(spec, BOARD_SLOTS[0].id)}`,
      error: false,
    };
  } catch (error) {
    return { text: error.message, error: true };
  }
}

function buildCustomClueSpec(form) {
  if (form.type === "identity") {
    return countScope(scopeFromForm({ ...form, mainScopeKind: "personSelf" }, "main"), form.targetVerdict, 1, "=");
  }
  if (form.type === "count") {
    return countScope(scopeFromForm(form, "main"), form.targetVerdict, parseCustomCount(form.count, true), form.op);
  }
  if (form.type === "parity") {
    return parityScope(scopeFromForm(form, "main"), form.targetVerdict, form.parity);
  }
  if (form.type === "compare") {
    return compareScopeCounts(
      scopeFromForm(form, "left"),
      form.leftVerdict,
      scopeFromForm(form, "right"),
      form.rightVerdict,
      form.compareOp,
    );
  }
  if (form.type === "majority") {
    return { type: "majority", scope: scopeFromForm(form, "main"), verdict: form.targetVerdict };
  }
  if (form.type === "exactOne" || form.type === "atLeastOne" || form.type === "notAllSame") {
    return {
      type: form.type,
      scopes: [scopeFromForm(form, "a"), scopeFromForm(form, "b"), scopeFromForm(form, "c")],
      verdict: form.targetVerdict,
    };
  }
  if (form.type === "pair") {
    return {
      type: "pair",
      scope: scopeFromForm(form, "pair"),
      relation: form.relation,
    };
  }
  if (form.type === "connected") {
    return { type: "connected", scope: scopeFromForm(form, "connected"), verdict: form.targetVerdict };
  }
  if (form.type === "extremeNeighbors") {
    return { type: "extremeNeighbors", verdict: form.targetVerdict, mode: form.extremeMode };
  }
  if (form.type === "ifThen") {
    return {
      type: "ifThen",
      condition: simplePredicateFromForm(form, "condition"),
      consequence: simplePredicateFromForm(form, "consequence"),
    };
  }
  throw new Error("请选择一个有效的线索类型。");
}

function simplePredicateFromForm(form, prefix) {
  const type = form[`${prefix}PredicateType`];
  if (type === "count") {
    return countScope(
      scopeFromForm(form, prefix),
      form[`${prefix}Verdict`],
      parseCustomCount(form[`${prefix}Count`], false),
      form[`${prefix}Op`],
    );
  }
  if (type === "parity") {
    return parityScope(scopeFromForm(form, prefix), form[`${prefix}Verdict`], form[`${prefix}Parity`]);
  }
  throw new Error("条件线索只支持数量或奇偶判断。");
}

function scopeFromForm(form, prefix) {
  const kind = form[`${prefix}ScopeKind`];
  if (kind.startsWith("person")) {
    return personScope(kind, validPersonId(form[`${prefix}ScopePersonId`]), validDirection(form[`${prefix}ScopeDirection`]));
  }
  if (kind === "absRow") return rowScope(clampIndex(form[`${prefix}ScopeRow`], ROWS));
  if (kind === "absColumn") return columnScope(clampIndex(form[`${prefix}ScopeCol`], COLS));
  if (kind === "slot") return slotScope(validSlotId(form[`${prefix}ScopeSlotId`]));
  if (kind === "direction") return directionScope(validDirection(form[`${prefix}ScopeDirection`]));
  if (kind === "direct") return directScope(validDirection(form[`${prefix}ScopeDirection`]));
  if (kind === "commonNeighbors") return commonNeighborsScope(validSlotId(form[`${prefix}ScopeAnchorSlotId`] ?? form[`${prefix}ScopeSlotId`]));
  if (kind === "between") return betweenScope(validSlotId(form[`${prefix}ScopeAnchorSlotId`] ?? form[`${prefix}ScopeSlotId`]));
  if (SCOPE_OPTIONS.some(([value]) => value === kind)) return kind;
  throw new Error("请选择一个有效的范围。");
}

function parseCustomCount(value, allowAll) {
  const text = String(value ?? "").trim().toLowerCase();
  if (allowAll && text === "all") return "all";
  const number = Number.parseInt(text, 10);
  if (!Number.isFinite(number) || number < 0) throw new Error("数量必须是 0 或更大的整数。");
  return number;
}

function clampIndex(value, size) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return 0;
  return Math.min(size - 1, Math.max(0, number));
}

function validSlotId(slotId) {
  return slotById(slotId) ? slotId : BOARD_SLOTS[0].id;
}

function validPersonId(personId) {
  return personById(personId) ? personId : BOARD_PEOPLE[0]?.id;
}

function validDirection(direction) {
  return ["up", "down", "left", "right"].includes(direction) ? direction : "right";
}

function personScope(kind, personId, direction) {
  const relation = {
    personSelf: "self",
    personRow: "row",
    personColumn: "column",
    personNeighbors: "neighbors",
    personOrthogonal: "orthogonal",
    personDiagonal: "diagonal",
    personDirection: "direction",
    personDirect: "direct",
  }[kind];
  if (!relation) throw new Error("请选择一个有效的人物范围。");
  return { kind: "person", personId, relation, direction };
}

function buildClueCards(count, seed) {
  const normalized = normalizeClueCount(count);
  const random = seededRandom(seed);
  const tags = shuffle([...BASE_CLUE_CARDS.map((card) => card.role), ...CLUE_TAGS], random);
  const cards = [];

  for (let index = 0; index < normalized; index += 1) {
    const name = `线索 ${String(index + 1).padStart(3, "0")}`;
    const role = tags[index % tags.length];
    const verdict = random() < 0.56 ? "good" : "bad";
    cards.push(clueCard(`card-${String(index + 1).padStart(2, "0")}`, name, role, verdict, randomClueSpec(random)));
  }
  return cards.sort((a, b) => compareCardsByDifficulty(a, b));
}

function normalizeClueCount(value) {
  const count = Number.parseInt(value, 10);
  if (!Number.isFinite(count)) return MIN_CLUE_CARDS;
  return Math.max(MIN_CLUE_CARDS, count);
}

function normalizeBoardRows(value) {
  return normalizeBoardSize(value, MAX_BOARD_ROWS, DEFAULT_ROWS);
}

function normalizeBoardCols(value) {
  return normalizeBoardSize(value, MAX_BOARD_COLS, DEFAULT_COLS);
}

function normalizeBoardSize(value, max, fallback) {
  const size = Number.parseInt(value, 10);
  if (!Number.isFinite(size)) return fallback;
  return Math.min(max, Math.max(MIN_BOARD_SIZE, size));
}

function createBoardSlots(rows, cols) {
  return Array.from({ length: rows * cols }, (_, index) => ({
    id: `slot-${index}`,
    row: Math.floor(index / cols),
    col: index % cols,
  }));
}

function createBoardPeople(rows, cols, seed) {
  const slots = createBoardSlots(rows, cols);
  const names = shuffle(PERSON_NAMES, seededRandom(seed || 1));
  return slots.map((slot, index) => ({
    id: `person-${index}`,
    name: names[index % names.length],
    slotId: slot.id,
    row: slot.row,
    col: slot.col,
  }));
}

function buildBoardPeople(rows, cols, seed) {
  return createBoardPeople(rows, cols, seed + 97_531);
}

function setActiveBoard(rows, cols, people = BOARD_PEOPLE) {
  ROWS = rows;
  COLS = cols;
  BOARD_SLOTS = createBoardSlots(rows, cols);
  BOARD_PEOPLE = people;
}

function cloneClueSpec(spec) {
  return JSON.parse(JSON.stringify(spec));
}

function createSeed() {
  return Date.now() + Math.floor(Math.random() * 1_000_000);
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const out = [...items];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [out[index], out[swapIndex]] = [out[swapIndex], out[index]];
  }
  return out;
}

function randomPick(items, random) {
  return items[Math.floor(random() * items.length)];
}

function randomInt(min, max, random) {
  return min + Math.floor(random() * (max - min + 1));
}

function randomVerdict(random) {
  return random() < 0.5 ? "good" : "bad";
}

function randomClueSpec(random) {
  const factories = [
    randomCountSpec,
    randomParitySpec,
    randomCompareSpec,
    randomMajoritySpec,
    randomAggregateSpec,
    randomExactOneSpec,
    randomPairSpec,
    randomConnectedSpec,
    randomExtremeSpec,
    randomIfThenSpec,
  ];
  return randomPick(factories, random)(random);
}

function randomCountSpec(random) {
  const scope = randomScope(random);
  const maxCount = Math.min(4, estimatedScopeSize(scope));
  const count = random() < 0.12 ? "all" : randomInt(0, maxCount, random);
  const op = count === "all" ? "=" : randomCountOp(count, maxCount, random);
  return countScope(scope, randomVerdict(random), count, op);
}

function randomParitySpec(random) {
  return parityScope(randomScope(random), randomVerdict(random), randomPick(["odd", "even"], random));
}

function randomCompareSpec(random) {
  let leftScope = randomScope(random);
  let rightScope = randomScope(random);
  let leftVerdict = randomVerdict(random);
  let rightVerdict = randomVerdict(random);
  for (let attempts = 0; attempts < 8 && scopeKey(leftScope) === scopeKey(rightScope) && leftVerdict === rightVerdict; attempts += 1) {
    rightScope = randomScope(random);
    rightVerdict = randomVerdict(random);
  }
  return compareScopeCounts(
    leftScope,
    leftVerdict,
    rightScope,
    rightVerdict,
    randomPick(["=", ">", "<", ">=", "<="], random),
  );
}

function randomMajoritySpec(random) {
  return { type: "majority", scope: randomScope(random), verdict: randomVerdict(random) };
}

function randomAggregateSpec(random) {
  const scopes = uniqueScopes(
    [randomNonGlobalScope(random), randomNonGlobalScope(random), randomNonGlobalScope(random)],
    randomNonGlobalScope,
    random,
  );
  const maxCount = Math.max(1, Math.min(estimatedScopeSize(groupScope(scopes)), BOARD_SLOTS.length));
  const count = randomInt(1, Math.min(5, maxCount), random);
  return countScope(
    groupScope(scopes),
    randomVerdict(random),
    count,
    randomCountOp(count, maxCount, random),
  );
}

function randomExactOneSpec(random) {
  const scopes = uniqueScopes([randomSingleishScope(random), randomSingleishScope(random), randomSingleishScope(random)], randomSingleishScope, random);
  return {
    type: randomPick(["exactOne", "atLeastOne", "notAllSame"], random),
    scopes,
    verdict: randomVerdict(random),
  };
}

function randomPairSpec(random) {
  return {
    type: "pair",
    scope: randomSingleCellScope(random),
    relation: randomPick(["same", "different", "xorGood"], random),
  };
}

function randomConnectedSpec(random) {
  return { type: "connected", scope: randomPick(["all", "edges", "corners", "cross", "mainDiagonal", "antiDiagonal"], random), verdict: randomVerdict(random) };
}

function randomExtremeSpec(random) {
  return {
    type: "extremeNeighbors",
    verdict: randomVerdict(random),
    mode: randomPick(["most", "least"], random),
  };
}

function randomIfThenSpec(random) {
  let condition = randomSimplePredicate(random);
  let consequence = randomSimplePredicate(random);
  for (let attempts = 0; attempts < 8 && clueSpecKey(condition) === clueSpecKey(consequence); attempts += 1) {
    consequence = randomSimplePredicate(random);
  }
  return {
    type: "ifThen",
    condition,
    consequence,
  };
}

function randomSimplePredicate(random) {
  const scope = randomScope(random);
  if (random() < 0.5) {
    const maxCount = Math.min(3, estimatedScopeSize(scope));
    const count = randomInt(0, maxCount, random);
    return countScope(scope, randomVerdict(random), count, randomCountOp(count, maxCount, random));
  }
  return parityScope(scope, randomVerdict(random), randomPick(["odd", "even"], random));
}

function randomCountOp(count, maxCount, random) {
  if (count === 0) return randomPick(["=", "<="], random);
  if (count >= maxCount) return randomPick(["=", ">="], random);
  return randomPick(["=", "=", ">=", "<="], random);
}

function randomScope(random) {
  if (BOARD_PEOPLE.length > 0 && random() < 0.35) {
    return randomPersonScope(random);
  }
  return randomPick(
    [
      "row",
      "column",
      "neighbors",
      "orthogonal",
      "diagonal",
      "corners",
      "edges",
      "center",
      "all",
      "cross",
      "mainDiagonal",
      "antiDiagonal",
      directionScope(randomPick(["up", "down", "left", "right"], random)),
      rowScope(randomInt(0, ROWS - 1, random)),
      columnScope(randomInt(0, COLS - 1, random)),
      directScope(randomPick(["up", "down", "left", "right"], random)),
      commonNeighborsScope(anchorSlotId(random)),
      betweenScope(anchorSlotId(random)),
    ],
    random,
  );
}

function randomNonGlobalScope(random) {
  let scope = randomScope(random);
  for (let attempts = 0; attempts < 8 && scope === "all"; attempts += 1) {
    scope = randomScope(random);
  }
  return scope === "all" ? "edges" : scope;
}

function randomSingleishScope(random) {
  if (BOARD_PEOPLE.length > 0 && random() < 0.3) {
    return randomPick(
      [
        personScope("personSelf", randomPersonId(random), "right"),
        personScope("personDirect", randomPersonId(random), randomPick(["up", "down", "left", "right"], random)),
        personScope("personOrthogonal", randomPersonId(random), "right"),
        personScope("personDiagonal", randomPersonId(random), "right"),
      ],
      random,
    );
  }
  return randomPick(
    [
      "center",
      directScope(randomPick(["up", "down", "left", "right"], random)),
      rowScope(randomInt(0, ROWS - 1, random)),
      columnScope(randomInt(0, COLS - 1, random)),
      commonNeighborsScope(anchorSlotId(random)),
    ],
    random,
  );
}

function randomSingleCellScope(random) {
  if (BOARD_PEOPLE.length > 0 && random() < 0.35) {
    return randomPick(
      [
        personScope("personSelf", randomPersonId(random), "right"),
        personScope("personDirect", randomPersonId(random), randomPick(["up", "down", "left", "right"], random)),
      ],
      random,
    );
  }
  return randomPick(
    [
      directScope(randomPick(["up", "down", "left", "right"], random)),
      slotScope(anchorSlotId(random)),
      slotScope(anchorSlotId(random)),
    ],
    random,
  );
}

function randomPersonScope(random) {
  return randomPick(
    [
      personScope("personSelf", randomPersonId(random), "right"),
      personScope("personRow", randomPersonId(random), "right"),
      personScope("personColumn", randomPersonId(random), "right"),
      personScope("personNeighbors", randomPersonId(random), "right"),
      personScope("personOrthogonal", randomPersonId(random), "right"),
      personScope("personDiagonal", randomPersonId(random), "right"),
      personScope("personDirection", randomPersonId(random), randomPick(["up", "down", "left", "right"], random)),
      personScope("personDirect", randomPersonId(random), randomPick(["up", "down", "left", "right"], random)),
    ],
    random,
  );
}

function randomPersonId(random) {
  return randomPick(BOARD_PEOPLE, random)?.id ?? BOARD_PEOPLE[0]?.id;
}

function uniqueScopes(scopes, factory, random) {
  const out = [];
  for (const scope of scopes) {
    let candidate = scope;
    for (let attempts = 0; attempts < 8 && out.some((item) => scopeKey(item) === scopeKey(candidate)); attempts += 1) {
      candidate = factory(random);
    }
    out.push(candidate);
  }
  return out;
}

function scopeKey(scope) {
  if (typeof scope === "string") return scope;
  return JSON.stringify(scope);
}

function clueSpecKey(spec) {
  return JSON.stringify(spec);
}

function clueInstanceKey(clue) {
  return JSON.stringify(clue);
}

function estimatedScopeSize(scope) {
  if (typeof scope === "object" && scope.kind === "group") {
    return scope.scopes.reduce((sum, item) => sum + estimatedScopeSize(item), 0);
  }
  if (typeof scope === "object" && scope.kind === "direct") return 1;
  if (typeof scope === "object" && scope.kind === "direction") return Math.max(ROWS, COLS) - 1;
  if (typeof scope === "object" && scope.kind === "row") return COLS;
  if (typeof scope === "object" && scope.kind === "column") return ROWS;
  if (typeof scope === "object" && scope.kind === "slot") return 1;
  if (typeof scope === "object" && scope.kind === "person") {
    if (scope.relation === "self" || scope.relation === "direct") return 1;
    if (scope.relation === "row") return COLS;
    if (scope.relation === "column") return ROWS;
    if (scope.relation === "direction") return Math.max(ROWS, COLS) - 1;
    if (["neighbors", "orthogonal", "diagonal"].includes(scope.relation)) return 4;
  }
  if (typeof scope === "object" && ["commonNeighbors", "between"].includes(scope.kind)) return 2;
  if (scope === "all") return BOARD_SLOTS.length;
  if (scope === "edges") return BOARD_SLOTS.filter(isEdge).length;
  if (scope === "corners") return BOARD_SLOTS.filter(isCorner).length;
  if (scope === "center") return BOARD_SLOTS.filter(isCenter).length;
  if (scope === "row") return COLS;
  if (scope === "column") return ROWS;
  if (scope === "cross") return resolveTarget({ kind: "cross" }).length;
  if (["mainDiagonal", "antiDiagonal"].includes(scope)) return Math.min(ROWS, COLS);
  if (["neighbors", "orthogonal", "diagonal"].includes(scope)) return 4;
  return 3;
}

function anchorSlotId(random) {
  return BOARD_SLOTS[randomInt(0, BOARD_SLOTS.length - 1, random)].id;
}

function compareCardsForDeck(a, b, candidateMap) {
  const aCandidate = candidateMap.get(a.id);
  const bCandidate = candidateMap.get(b.id);
  const aAvailable = aCandidate ? 0 : 1;
  const bAvailable = bCandidate ? 0 : 1;
  if (aAvailable !== bAvailable) return aAvailable - bAvailable;

  if (Boolean(a.custom) !== Boolean(b.custom)) return a.custom ? -1 : 1;
  if (a.custom && b.custom && a.customRank !== b.customRank) return b.customRank - a.customRank;

  const difficultyOrder = compareCardsByDifficulty(a, b);
  if (difficultyOrder !== 0) return difficultyOrder;

  if (Boolean(a.reusable) !== Boolean(b.reusable)) return a.reusable ? -1 : 1;

  const aSlots = aCandidate?.legalSlots.length ?? 0;
  const bSlots = bCandidate?.legalSlots.length ?? 0;
  if (aSlots !== bSlots) return bSlots - aSlots;

  return a.id.localeCompare(b.id);
}

function compareCardsByDifficulty(a, b) {
  const aDifficulty = clueDifficulty(a.clueSpec);
  const bDifficulty = clueDifficulty(b.clueSpec);
  if (aDifficulty.rank !== bDifficulty.rank) return aDifficulty.rank - bDifficulty.rank;
  if (aDifficulty.score !== bDifficulty.score) return aDifficulty.score - bDifficulty.score;
  return a.id.localeCompare(b.id);
}

function clueDifficulty(spec) {
  const score = clueDifficultyScore(spec);
  if (score <= 2) return { level: "easy", rank: 0, label: "易", score };
  if (score <= 5) return { level: "medium", rank: 1, label: "中", score };
  return { level: "hard", rank: 2, label: "难", score };
}

function clueDifficultyScore(spec) {
  if (!spec || spec.type === "blank") return 0;
  if (spec.type === "count") {
    const operatorWeight = ["=", "<="].includes(spec.op ?? "=") ? 0 : 1;
    return 1 + scopeDifficulty(spec.scope) + operatorWeight;
  }
  if (spec.type === "parity") {
    return 2 + scopeDifficulty(spec.scope);
  }
  if (spec.type === "majority") {
    return 2 + scopeDifficulty(spec.scope);
  }
  if (spec.type === "pair") {
    return 2 + scopeDifficulty(spec.scope);
  }
  if (spec.type === "compare") {
    const operatorWeight = spec.op === "=" ? 0 : 1;
    return 3 + scopeDifficulty(spec.left.scope) + scopeDifficulty(spec.right.scope) + operatorWeight;
  }
  if (spec.type === "exactOne" || spec.type === "atLeastOne") {
    return 3 + multiScopeDifficulty(spec.scopes);
  }
  if (spec.type === "notAllSame") {
    return 4 + multiScopeDifficulty(spec.scopes);
  }
  if (spec.type === "connected") {
    return 4 + scopeDifficulty(spec.scope);
  }
  if (spec.type === "extremeNeighbors") {
    return 6;
  }
  if (spec.type === "ifThen") {
    return 6 + clueDifficultyScore(spec.condition) + clueDifficultyScore(spec.consequence);
  }
  return 5;
}

function multiScopeDifficulty(scopes) {
  if (!Array.isArray(scopes) || scopes.length === 0) return 0;
  const total = scopes.reduce((sum, scope) => sum + scopeDifficulty(scope), 0);
  return Math.max(1, total);
}

function scopeDifficulty(scope) {
  if (typeof scope === "string") {
    if (["center", "corners", "edges", "row", "column", "mainDiagonal", "antiDiagonal"].includes(scope)) return 0;
    if (["neighbors", "orthogonal", "diagonal", "cross"].includes(scope)) return 1;
    if (scope === "all") return BOARD_SLOTS.length > 12 ? 2 : 1;
    return 1;
  }
  if (!scope) return 1;
  if (scope.kind === "slot" || scope.kind === "direct") return 0;
  if (scope.kind === "person") {
    if (scope.relation === "self" || scope.relation === "direct") return 0;
    if (scope.relation === "row" || scope.relation === "column") return 1;
    return 2;
  }
  if (scope.kind === "row" || scope.kind === "column") return scope.relative ? 1 : 0;
  if (scope.kind === "direction") return 1;
  if (scope.kind === "commonNeighbors" || scope.kind === "between") return 2;
  if (scope.kind === "group") return 2 + multiScopeDifficulty(scope.scopes);
  return 1;
}

function legalPlacementsForCard(card, placements, validation) {
  const occupied = new Set(placements.map((item) => item.slotId));
  const usedCards = new Set(placements.map((item) => item.cardId));
  if (!card.reusable && usedCards.has(card.id)) return [];
  const targetSlots =
    card.reusable
      ? BOARD_SLOTS
      : placements.length === 0
      ? BOARD_SLOTS
      : validation.forced
          .filter((forced) => forced.verdict === card.verdict)
          .map((forced) => slotById(forced.slotId));

  if (usesLargeBoardFastPath(validation)) {
    return fastLegalPlacementsForCard(card, placements, targetSlots);
  }

  return targetSlots
    .filter((slot) => slot && !occupied.has(slot.id))
    .map((slot) => {
      const clue = instantiateClue(card.clueSpec, slot.id);
      if (!isStructurallyUsefulClue(clue)) return null;
      const trial = placements.concat({
        id: `${card.id}:${slot.id}:trial`,
        cardId: card.id,
        slotId: slot.id,
        verdict: card.verdict,
        clue,
        text: renderClue(card.clueSpec, slot.id),
      });
      return { slotId: slot.id, validation: validate(trial, { realtime: true }) };
    })
    .filter(Boolean)
    .filter(({ validation: next }) => {
      if (!next.consistent) return false;
      if (card.reusable) return true;
      return next.solved || next.forced.length > 0;
    });
}

function fastLegalPlacementsForCard(card, placements, targetSlots) {
  const occupied = new Set(placements.map((item) => item.slotId));
  const usedCards = new Set(placements.map((item) => item.cardId));
  if (!card.reusable && usedCards.has(card.id)) return [];
  return targetSlots
    .filter((slot) => slot && !occupied.has(slot.id))
    .map((slot) => {
      const clue = instantiateClue(card.clueSpec, slot.id);
      if (!isStructurallyUsefulClue(clue)) return null;
      const trial = placements.concat({
        id: `${card.id}:${slot.id}:trial`,
        cardId: card.id,
        slotId: slot.id,
        verdict: card.verdict,
        clue,
        text: renderClue(card.clueSpec, slot.id),
      });
      return { slotId: slot.id, validation: validate(trial, { realtime: true }) };
    })
    .filter(Boolean)
    .filter(({ validation: next }) => {
      if (!next.consistent) return false;
      if (card.reusable) return true;
      return next.solved || next.forced.length > 0;
    });
}

function usesLargeBoardFastPath(validation) {
  return BOARD_SLOTS.length > REALTIME_EXACT_VALIDATION_SLOT_LIMIT && validation?.approximate;
}

function validate(placements, options = {}) {
  const known = new Map(placements.map((item) => [item.slotId, item.verdict]));
  const clues = placements.map((item) => item.clue);
  const canEverCheckUniqueExactly = BOARD_SLOTS.length <= UNIQUE_EXACT_VALIDATION_SLOT_LIMIT;
  const realtimeLargeBoard =
    BOARD_SLOTS.length > REALTIME_EXACT_VALIDATION_SLOT_LIMIT && (!options.exactUnique || !canEverCheckUniqueExactly);
  if (realtimeLargeBoard) {
    const state = propagateApproximateState(known, clues);
    return {
      consistent: state.consistent,
      forced: state.forced.filter((item) => !known.has(item.slotId)),
      solved: known.size === BOARD_SLOTS.length,
      unique: false,
      solutionCount: state.consistent ? null : 0,
      approximate: true,
    };
  }
  const state = placements.length ? findForced(known, clues) : { consistent: true, forced: [], solutionCount: 0 };
  const startKnown = placements[0] ? new Map([[placements[0].slotId, placements[0].verdict]]) : new Map();
  const canCheckUniqueExactly =
    canEverCheckUniqueExactly && (BOARD_SLOTS.length <= REALTIME_EXACT_VALIDATION_SLOT_LIMIT || options.exactUnique);
  return {
    consistent: state.consistent,
    forced: state.forced.filter((item) => !known.has(item.slotId)),
    solved: known.size === BOARD_SLOTS.length,
    unique: canCheckUniqueExactly && placements.length > 0 && enumerateSolutions(startKnown, clues, 2).length === 1,
    solutionCount: state.solutionCount,
    approximate: !canCheckUniqueExactly,
  };
}

function findForced(known, clues) {
  const solutions = enumerateSolutions(known, clues);
  if (solutions.length === 0) return { consistent: false, forced: [], solutionCount: 0 };
  const forced = [];
  for (const slot of BOARD_SLOTS) {
    if (known.has(slot.id)) continue;
    const values = new Set(solutions.map((solution) => solution[slot.id]));
    if (values.size === 1) forced.push({ slotId: slot.id, verdict: [...values][0] });
  }
  return { consistent: true, forced, solutionCount: solutions.length };
}

function propagateApproximateState(initialKnown, clues) {
  const known = new Map(initialKnown);
  let changed = true;

  while (changed) {
    changed = false;
    if (!cluesEveryMayHold(clues, known)) {
      return { consistent: false, forced: [], known };
    }

    for (const slot of BOARD_SLOTS) {
      if (known.has(slot.id)) continue;
      const canBeGood = cluesEveryMayHold(clues, withKnown(known, slot.id, "good"));
      const canBeBad = cluesEveryMayHold(clues, withKnown(known, slot.id, "bad"));

      if (!canBeGood && !canBeBad) {
        return { consistent: false, forced: [], known };
      }
      if (canBeGood && !canBeBad) {
        known.set(slot.id, "good");
        changed = true;
      } else if (!canBeGood && canBeBad) {
        known.set(slot.id, "bad");
        changed = true;
      }
    }
  }

  const forced = [...known.entries()]
    .filter(([slotId]) => !initialKnown.has(slotId))
    .map(([slotId, verdict]) => ({ slotId, verdict }));
  return { consistent: true, forced, known };
}

function withKnown(known, slotId, verdict) {
  const next = new Map(known);
  next.set(slotId, verdict);
  return next;
}

function cluesEveryMayHold(clues, known) {
  return clues.every((clue) => partialClueMayBeTrue(clue, known));
}

function partialClueMayBeTrue(clue, known) {
  if (!isStructurallyUsefulClue(clue)) return false;
  if (clue.type === "blank") return true;
  if (clue.type === "count") {
    const range = verdictCountRange(clue.target, clue.verdict, known);
    return numberRangeCanSatisfy(range.min, range.max, clue.op, clue.count);
  }
  if (clue.type === "parity") {
    const range = verdictCountRange(clue.target, clue.verdict, known);
    if (range.size === 0) return false;
    if (range.unknown > 0) return true;
    return clue.parity === "odd" ? range.min % 2 === 1 : range.min % 2 === 0;
  }
  if (clue.type === "compare") {
    const left = verdictCountRange(clue.left.target, clue.left.verdict, known);
    const right = verdictCountRange(clue.right.target, clue.right.verdict, known);
    return left.size > 0 && right.size > 0 && rangeCompareMayHold(left, clue.op, right);
  }
  if (clue.type === "majority") {
    const range = verdictCountRange(clue.target, clue.verdict, known);
    if (range.size === 0) return false;
    return range.max > range.size - range.max;
  }
  if (clue.type === "exactOne" || clue.type === "atLeastOne") {
    const range = verdictCountRangeForTargets(clue.targets, clue.verdict, known);
    if (range.size === 0) return false;
    return clue.type === "exactOne" ? range.min <= 1 && range.max >= 1 : range.max >= 1;
  }
  if (clue.type === "notAllSame") {
    return notAllSameMayHold(clue.targets, known);
  }
  if (clue.type === "pair") {
    return pairRelationMayHold(clue, known);
  }
  if (clue.type === "connected") {
    return connectedClueMayHold(clue, known);
  }
  if (clue.type === "extremeNeighbors") {
    return partialExtremeMayHold(clue, known);
  }
  if (clue.type === "ifThen") {
    return partialClueMayBeFalse(clue.condition, known) || partialClueMayBeTrue(clue.consequence, known);
  }
  return false;
}

function partialClueMayBeFalse(clue, known) {
  if (!isStructurallyUsefulClue(clue)) return true;
  if (clue.type === "blank") return false;
  if (clue.type === "count") {
    const range = verdictCountRange(clue.target, clue.verdict, known);
    return numberRangeCanFail(range.min, range.max, clue.op, clue.count);
  }
  if (clue.type === "parity") {
    const range = verdictCountRange(clue.target, clue.verdict, known);
    if (range.size === 0) return true;
    if (range.unknown > 0) return true;
    return clue.parity === "odd" ? range.min % 2 === 0 : range.min % 2 === 1;
  }
  if (clue.type === "compare") {
    const left = verdictCountRange(clue.left.target, clue.left.verdict, known);
    const right = verdictCountRange(clue.right.target, clue.right.verdict, known);
    return left.size === 0 || right.size === 0 || rangeCompareMayFail(left, clue.op, right);
  }
  if (clue.type === "majority") {
    const range = verdictCountRange(clue.target, clue.verdict, known);
    return range.size === 0 || range.min <= range.size - range.min;
  }
  if (clue.type === "exactOne" || clue.type === "atLeastOne") {
    const range = verdictCountRangeForTargets(clue.targets, clue.verdict, known);
    if (range.size === 0) return true;
    return clue.type === "exactOne" ? range.min === 0 || range.max > 1 : range.min === 0;
  }
  if (clue.type === "notAllSame") {
    return allSameMayHold(clue.targets, known);
  }
  if (clue.type === "pair") {
    return pairRelationMayFail(clue, known);
  }
  if (clue.type === "connected" || clue.type === "extremeNeighbors") {
    if (allSlotsKnown(known)) return !evaluateClue(clue, assignmentFromKnown(known));
    return true;
  }
  if (clue.type === "ifThen") {
    return partialClueMayBeTrue(clue.condition, known) && partialClueMayBeFalse(clue.consequence, known);
  }
  return true;
}

function verdictCountRange(target, verdict, known) {
  return verdictCountRangeForIds(resolveTarget(target), verdict, known);
}

function verdictCountRangeForTargets(targets, verdict, known) {
  return verdictCountRangeForIds(targets.flatMap((target) => resolveTarget(target)).filter(unique), verdict, known);
}

function verdictCountRangeForIds(ids, verdict, known) {
  let fixed = 0;
  let unknown = 0;
  for (const id of ids) {
    const value = known.get(id);
    if (value === verdict) fixed += 1;
    if (!value) unknown += 1;
  }
  return {
    min: fixed,
    max: fixed + unknown,
    unknown,
    size: ids.length,
  };
}

function numberRangeCanSatisfy(min, max, op, target) {
  if (op === "=") return min <= target && target <= max;
  if (op === ">") return max > target;
  if (op === "<") return min < target;
  if (op === ">=") return max >= target;
  if (op === "<=") return min <= target;
  return false;
}

function numberRangeCanFail(min, max, op, target) {
  if (op === "=") return min !== max || min !== target;
  if (op === ">") return min <= target;
  if (op === "<") return max >= target;
  if (op === ">=") return min < target;
  if (op === "<=") return max > target;
  return true;
}

function rangeCompareMayHold(left, op, right) {
  if (op === "=") return left.min <= right.max && right.min <= left.max;
  if (op === ">") return left.max > right.min;
  if (op === "<") return left.min < right.max;
  if (op === ">=") return left.max >= right.min;
  if (op === "<=") return left.min <= right.max;
  return false;
}

function rangeCompareMayFail(left, op, right) {
  if (op === "=") return left.min !== left.max || right.min !== right.max || left.min !== right.min;
  if (op === ">") return left.min <= right.max;
  if (op === "<") return left.max >= right.min;
  if (op === ">=") return left.min < right.max;
  if (op === "<=") return left.max > right.min;
  return true;
}

function notAllSameMayHold(targets, known) {
  const ids = targets.flatMap((target) => resolveTarget(target)).filter(unique);
  if (ids.length <= 1) return false;
  const values = ids.map((id) => known.get(id)).filter(Boolean);
  if (new Set(values).size > 1) return true;
  return values.length < ids.length;
}

function allSameMayHold(targets, known) {
  const ids = targets.flatMap((target) => resolveTarget(target)).filter(unique);
  if (ids.length === 0) return true;
  const values = ids.map((id) => known.get(id)).filter(Boolean);
  return new Set(values).size <= 1;
}

function pairRelationMayHold(clue, known) {
  const ids = resolveTarget(clue.target);
  if (ids.length !== 1 || ids[0] === clue.sourceSlotId) return false;
  return relationCanMatch(possibleVerdicts(clue.sourceSlotId, known), possibleVerdicts(ids[0], known), clue.relation);
}

function pairRelationMayFail(clue, known) {
  const ids = resolveTarget(clue.target);
  if (ids.length !== 1 || ids[0] === clue.sourceSlotId) return true;
  return relationCanFail(possibleVerdicts(clue.sourceSlotId, known), possibleVerdicts(ids[0], known), clue.relation);
}

function possibleVerdicts(slotId, known) {
  const value = known.get(slotId);
  return value ? [value] : ["good", "bad"];
}

function relationCanMatch(leftValues, rightValues, relation) {
  return leftValues.some((left) => rightValues.some((right) => pairRelationMatches(left, right, relation)));
}

function relationCanFail(leftValues, rightValues, relation) {
  return leftValues.some((left) => rightValues.some((right) => !pairRelationMatches(left, right, relation)));
}

function pairRelationMatches(left, right, relation) {
  if (relation === "same") return left === right;
  if (relation === "different") return left !== right;
  if (relation === "xorGood") return [left, right].filter((value) => value === "good").length === 1;
  return false;
}

function connectedClueMayHold(clue, known) {
  const ids = resolveTarget(clue.target);
  if (ids.length === 0) return false;
  const selected = ids.filter((id) => known.get(id) === clue.verdict);
  const possible = ids.filter((id) => known.get(id) !== oppositeVerdict(clue.verdict));
  if (possible.length < 2) return false;
  if (selected.length === 0) return possible.some((id) => directionalNeighbors(id, false).some((next) => possible.includes(next)));
  const component = connectedComponentWithin(selected[0], possible);
  return selected.every((id) => component.has(id)) && component.size >= 2;
}

function connectedComponentWithin(startId, ids) {
  const allowed = new Set(ids);
  const seen = new Set([startId]);
  const queue = [startId];
  while (queue.length) {
    const current = queue.shift();
    for (const next of directionalNeighbors(current, false)) {
      if (allowed.has(next) && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

function partialExtremeMayHold(clue, known) {
  if (!allSlotsKnown(known)) return true;
  return evaluateClue(clue, assignmentFromKnown(known));
}

function allSlotsKnown(known) {
  return BOARD_SLOTS.every((slot) => known.has(slot.id));
}

function assignmentFromKnown(known) {
  return Object.fromEntries(BOARD_SLOTS.map((slot) => [slot.id, known.get(slot.id)]));
}

function enumerateSolutions(known, clues, limit = Infinity) {
  const out = [];
  const assignment = {};
  const ids = BOARD_SLOTS.map((slot) => slot.id);

  function search(index) {
    if (out.length >= limit) return;
    if (index === ids.length) {
      if (clues.every((clue) => evaluateClue(clue, assignment))) out.push({ ...assignment });
      return;
    }
    const id = ids[index];
    const fixed = known.get(id);
    if (fixed) {
      assignment[id] = fixed;
      search(index + 1);
      delete assignment[id];
      return;
    }
    assignment[id] = "good";
    search(index + 1);
    assignment[id] = "bad";
    search(index + 1);
    delete assignment[id];
  }

  search(0);
  return out;
}

function evaluateClue(clue, assignment) {
  if (!isStructurallyUsefulClue(clue)) {
    return false;
  }
  if (clue.type === "blank") {
    return true;
  }
  if (clue.type === "count") {
    const target = resolveTarget(clue.target);
    return target.length > 0 && compareNumber(target.filter((id) => assignment[id] === clue.verdict).length, clue.op, clue.count);
  }
  if (clue.type === "parity") {
    const target = resolveTarget(clue.target);
    if (target.length === 0) return false;
    const count = target.filter((id) => assignment[id] === clue.verdict).length;
    return clue.parity === "odd" ? count % 2 === 1 : count % 2 === 0;
  }
  if (clue.type === "compare") {
    const leftTarget = resolveTarget(clue.left.target);
    const rightTarget = resolveTarget(clue.right.target);
    if (leftTarget.length === 0 || rightTarget.length === 0) return false;
    const left = leftTarget.filter((id) => assignment[id] === clue.left.verdict).length;
    const right = rightTarget.filter((id) => assignment[id] === clue.right.verdict).length;
    return compareNumber(left, clue.op, right);
  }
  if (clue.type === "majority") {
    const target = resolveTarget(clue.target);
    if (target.length === 0) return false;
    const selected = target.filter((id) => assignment[id] === clue.verdict).length;
    return selected > target.length - selected;
  }
  if (clue.type === "exactOne" || clue.type === "atLeastOne") {
    const ids = clue.targets
      .flatMap((target) => resolveTarget(target))
      .filter(unique);
    if (ids.length === 0) return false;
    const matched = ids
      .filter((id) => assignment[id] === clue.verdict).length;
    return clue.type === "exactOne" ? matched === 1 : matched >= 1;
  }
  if (clue.type === "notAllSame") {
    const values = clue.targets.flatMap((target) => resolveTarget(target)).filter(unique).map((id) => assignment[id]);
    return values.length > 1 && new Set(values).size > 1;
  }
  if (clue.type === "pair") {
    const ids = resolveTarget(clue.target);
    if (ids.length !== 1) return false;
    if (ids[0] === clue.sourceSlotId) return false;
    if (clue.relation === "same") return assignment[clue.sourceSlotId] === assignment[ids[0]];
    if (clue.relation === "different") return assignment[clue.sourceSlotId] !== assignment[ids[0]];
    if (clue.relation === "xorGood") {
      return [assignment[clue.sourceSlotId], assignment[ids[0]]].filter((value) => value === "good").length === 1;
    }
  }
  if (clue.type === "connected") {
    const selected = resolveTarget(clue.target).filter((id) => assignment[id] === clue.verdict);
    return selected.length >= 2 && isConnected(selected);
  }
  if (clue.type === "extremeNeighbors") {
    return hasUniqueExtremeNeighborCount(clue.sourceSlotId, clue.verdict, clue.mode, assignment);
  }
  if (clue.type === "ifThen") {
    return !evaluateClue(clue.condition, assignment) || evaluateClue(clue.consequence, assignment);
  }
  return false;
}

function instantiateClue(spec, sourceSlotId) {
  if (spec.type === "blank") {
    return { type: "blank" };
  }
  if (spec.type === "count") {
    const target = instantiateTarget(spec.scope, sourceSlotId);
    return {
      type: "count",
      target,
      verdict: spec.verdict,
      op: spec.op ?? "=",
      count: resolveSpecCount(spec.count, target),
    };
  }
  if (spec.type === "parity") {
    return {
      type: "parity",
      target: instantiateTarget(spec.scope, sourceSlotId),
      verdict: spec.verdict,
      parity: spec.parity,
    };
  }
  if (spec.type === "compare") {
    return {
      type: "compare",
      left: {
        target: instantiateTarget(spec.left.scope, sourceSlotId),
        verdict: spec.left.verdict,
      },
      op: spec.op,
      right: {
        target: instantiateTarget(spec.right.scope, sourceSlotId),
        verdict: spec.right.verdict,
      },
    };
  }
  if (spec.type === "majority") {
    return {
      type: "majority",
      target: instantiateTarget(spec.scope, sourceSlotId),
      verdict: spec.verdict,
    };
  }
  if (spec.type === "exactOne" || spec.type === "atLeastOne" || spec.type === "notAllSame") {
    return {
      type: spec.type,
      targets: spec.scopes.map((scope) => instantiateTarget(scope, sourceSlotId)),
      verdict: spec.verdict,
    };
  }
  if (spec.type === "pair") {
    return {
      type: "pair",
      sourceSlotId,
      target: instantiateTarget(spec.scope, sourceSlotId),
      relation: spec.relation,
    };
  }
  if (spec.type === "connected") {
    return {
      type: "connected",
      target: instantiateTarget(spec.scope, sourceSlotId),
      verdict: spec.verdict,
    };
  }
  if (spec.type === "extremeNeighbors") {
    return {
      type: "extremeNeighbors",
      sourceSlotId,
      verdict: spec.verdict,
      mode: spec.mode,
    };
  }
  if (spec.type === "ifThen") {
    return {
      type: "ifThen",
      condition: instantiateClue(spec.condition, sourceSlotId),
      consequence: instantiateClue(spec.consequence, sourceSlotId),
    };
  }
  throw new Error(`Unsupported clue spec type: ${spec.type}`);
}

function renderClue(spec, sourceSlotId) {
  return renderClueText(spec, sourceSlotId, { relative: false });
}

function renderPreviewClue(spec, sourceSlotId) {
  return renderClueText(spec, sourceSlotId, { relative: true });
}

function renderClueText(spec, sourceSlotId, options) {
  const clue = instantiateClue(spec, sourceSlotId);
  const label = (target) => targetLabel(target, options);
  if (clue.type === "blank") {
    return "白板身份卡：只固定这个格子的好坏，不增加额外线索。";
  }
  if (clue.type === "count" && resolveTarget(clue.target).length === 1 && clue.op === "=" && clue.count === 1) {
    return `${label(clue.target)}是${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "count" && resolveTarget(clue.target).length === 1 && clue.count === 0 && ["=", "<="].includes(clue.op)) {
    return `${label(clue.target)}是${verdictText(oppositeVerdict(clue.verdict))}。`;
  }
  if (clue.type === "count" && spec.count === "all") {
    if (resolveTarget(clue.target).length === 1) return `${label(clue.target)}是${verdictText(clue.verdict)}。`;
    return `${label(clue.target)}全都是${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "count" && clue.count === 0 && ["=", "<="].includes(clue.op)) {
    return `${label(clue.target)}中没有${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "count") {
    return `${label(clue.target)}中${countOpText(clue.op)} ${clue.count} 个${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "parity") {
    return `${label(clue.target)}中有${clue.parity === "odd" ? "奇数" : "偶数"}个${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "compare") {
    return `${label(clue.left.target)}中的${verdictText(clue.left.verdict)}数量${opText(clue.op)}${label(
      clue.right.target,
    )}中的${verdictText(clue.right.verdict)}数量。`;
  }
  if (clue.type === "majority") {
    if (resolveTarget(clue.target).length === 1) return `${label(clue.target)}是${verdictText(clue.verdict)}。`;
    return `${label(clue.target)}中${verdictText(clue.verdict)}比${verdictText(oppositeVerdict(clue.verdict))}更多。`;
  }
  if (clue.type === "exactOne") {
    return `${targetCollectionSubject(clue.targets, options)}，恰好 1 格是${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "atLeastOne") {
    return `${targetCollectionSubject(clue.targets, options)}，至少 1 格是${verdictText(clue.verdict)}。`;
  }
  if (clue.type === "notAllSame") {
    return `${targetCollectionSubject(clue.targets, options)}，不是同一阵营。`;
  }
  if (clue.type === "pair") {
    return pairClueText(clue, options);
  }
  if (clue.type === "connected") {
    return `${label(clue.target)}里至少 2 个${verdictText(clue.verdict)}，且这些${verdictText(clue.verdict)}必须正交连通。`;
  }
  if (clue.type === "extremeNeighbors") {
    return `本卡周围（含斜向）拥有${extremeText(clue.mode)}的${verdictText(clue.verdict)}邻居数量。`;
  }
  if (clue.type === "ifThen") {
    return `如果「${renderInstantiatedClue(clue.condition, options)}」，那么「${renderInstantiatedClue(clue.consequence, options)}」。`;
  }
  return "这是一条暂不支持的线索。";
}

function isStructurallyUsefulClue(clue) {
  if (clue.type === "blank") return true;
  if (clue.type === "count") {
    return isUsefulCountClue(clue);
  }
  if (clue.type === "parity" || clue.type === "majority" || clue.type === "connected") {
    return resolveTarget(clue.target).length > 0;
  }
  if (clue.type === "compare") {
    const left = resolveTarget(clue.left.target);
    const right = resolveTarget(clue.right.target);
    const sameTarget = sameIdSet(left, right);
    return left.length > 0 && right.length > 0 && !(sameTarget && clue.left.verdict === clue.right.verdict);
  }
  if (clue.type === "exactOne" || clue.type === "atLeastOne") {
    return clue.targets.flatMap((target) => resolveTarget(target)).filter(unique).length > 0;
  }
  if (clue.type === "notAllSame") {
    return clue.targets.flatMap((target) => resolveTarget(target)).filter(unique).length > 1;
  }
  if (clue.type === "pair") {
    const ids = resolveTarget(clue.target);
    return ids.length === 1 && ids[0] !== clue.sourceSlotId;
  }
  if (clue.type === "extremeNeighbors") {
    return neighbors(clue.sourceSlotId).length > 0;
  }
  if (clue.type === "ifThen") {
    return (
      isStructurallyUsefulClue(clue.condition) &&
      isStructurallyUsefulClue(clue.consequence) &&
      clueInstanceKey(clue.condition) !== clueInstanceKey(clue.consequence)
    );
  }
  return false;
}

function isUsefulCountClue(clue) {
  const size = resolveTarget(clue.target).length;
  if (size === 0) return false;
  if (clue.op === "=") return clue.count >= 0 && clue.count <= size;
  if (clue.op === ">") return clue.count >= 0 && clue.count < size;
  if (clue.op === ">=") return clue.count > 0 && clue.count <= size;
  if (clue.op === "<") return clue.count > 0 && clue.count <= size;
  if (clue.op === "<=") return clue.count >= 0 && clue.count < size;
  return false;
}

function instantiateTarget(scope, sourceSlotId) {
  const source = slotById(sourceSlotId);
  if (scope === "row") return { kind: "row", row: source.row, relative: true };
  if (scope === "column") return { kind: "column", col: source.col, relative: true };
  if (scope === "neighbors") return { kind: "neighbors", slotId: sourceSlotId, relative: true };
  if (scope === "orthogonal") return { kind: "orthogonal", slotId: sourceSlotId, relative: true };
  if (scope === "diagonal") return { kind: "diagonal", slotId: sourceSlotId, relative: true };
  if (typeof scope === "object" && scope.kind === "row") return { kind: "row", row: scope.row };
  if (typeof scope === "object" && scope.kind === "column") return { kind: "column", col: scope.col };
  if (typeof scope === "object" && scope.kind === "slot") return { kind: "slot", slotId: scope.slotId };
  if (typeof scope === "object" && scope.kind === "person") return { ...scope };
  if (typeof scope === "object" && scope.kind === "direction") {
    return { kind: "direction", slotId: sourceSlotId, direction: scope.direction, relative: true };
  }
  if (typeof scope === "object" && scope.kind === "direct") {
    return { kind: "direct", slotId: sourceSlotId, direction: scope.direction, relative: true };
  }
  if (typeof scope === "object" && scope.kind === "commonNeighbors") {
    return { kind: "commonNeighbors", slotId: sourceSlotId, anchorSlotId: scope.anchorSlotId, relative: true };
  }
  if (typeof scope === "object" && scope.kind === "between") {
    return { kind: "between", slotId: sourceSlotId, anchorSlotId: scope.anchorSlotId, relative: true };
  }
  if (typeof scope === "object" && scope.kind === "group") {
    return { kind: "group", targets: scope.scopes.map((item) => instantiateTarget(item, sourceSlotId)) };
  }
  return { kind: scope };
}

function countInTarget(target, verdict, assignment) {
  return resolveTarget(target).filter((id) => assignment[id] === verdict).length;
}

function resolveTarget(target) {
  if (target.kind === "slot") return slotById(target.slotId) ? [target.slotId] : [];
  if (target.kind === "person") return resolvePersonTarget(target);
  if (target.kind === "row") return BOARD_SLOTS.filter((slot) => slot.row === target.row).map((slot) => slot.id);
  if (target.kind === "column") return BOARD_SLOTS.filter((slot) => slot.col === target.col).map((slot) => slot.id);
  if (target.kind === "neighbors") return neighbors(target.slotId);
  if (target.kind === "orthogonal") return directionalNeighbors(target.slotId, false);
  if (target.kind === "diagonal") return directionalNeighbors(target.slotId, true);
  if (target.kind === "direction") return directionSlots(target.slotId, target.direction);
  if (target.kind === "direct") return directionSlots(target.slotId, target.direction).slice(0, 1);
  if (target.kind === "commonNeighbors") return commonNeighbors(target.slotId, target.anchorSlotId);
  if (target.kind === "between") return betweenSlots(target.slotId, target.anchorSlotId);
  if (target.kind === "group") return target.targets.flatMap(resolveTarget).filter(unique);
  if (target.kind === "corners") return BOARD_SLOTS.filter(isCorner).map((slot) => slot.id);
  if (target.kind === "edges") return BOARD_SLOTS.filter(isEdge).map((slot) => slot.id);
  if (target.kind === "center") return BOARD_SLOTS.filter(isCenter).map((slot) => slot.id);
  if (target.kind === "all") return BOARD_SLOTS.map((slot) => slot.id);
  if (target.kind === "cross") {
    const centerRows = new Set(middleIndexes(ROWS));
    const centerCols = new Set(middleIndexes(COLS));
    return BOARD_SLOTS.filter((slot) => centerRows.has(slot.row) || centerCols.has(slot.col)).map((slot) => slot.id);
  }
  if (target.kind === "mainDiagonal") return BOARD_SLOTS.filter((slot) => slot.row === slot.col).map((slot) => slot.id);
  if (target.kind === "antiDiagonal") return BOARD_SLOTS.filter((slot) => slot.row + slot.col === COLS - 1).map((slot) => slot.id);
  return [];
}

function resolvePersonTarget(target) {
  const person = personById(target.personId);
  if (!person || !slotById(person.slotId)) return [];
  if (target.relation === "self") return [person.slotId];
  if (target.relation === "row") return resolveTarget({ kind: "row", row: person.row });
  if (target.relation === "column") return resolveTarget({ kind: "column", col: person.col });
  if (target.relation === "neighbors") return neighbors(person.slotId);
  if (target.relation === "orthogonal") return directionalNeighbors(person.slotId, false);
  if (target.relation === "diagonal") return directionalNeighbors(person.slotId, true);
  if (target.relation === "direction") return directionSlots(person.slotId, target.direction);
  if (target.relation === "direct") return directionSlots(person.slotId, target.direction).slice(0, 1);
  return [];
}

function personTargetLabel(target) {
  const person = personById(target.personId);
  const name = person?.name ?? "该人物";
  if (target.relation === "self") return name;
  if (target.relation === "row") return `${name}所在行`;
  if (target.relation === "column") return `${name}所在列`;
  if (target.relation === "neighbors") return `${name}周围（含斜向）`;
  if (target.relation === "orthogonal") return `${name}的正交相邻格`;
  if (target.relation === "diagonal") return `${name}的斜向相邻格`;
  if (target.relation === "direction") return `${name}的${directionText(target.direction)}整条线`;
  if (target.relation === "direct") return `${name}的${directionText(target.direction)}相邻一格`;
  return `${name}相关范围`;
}

function resolveSpecCount(count, target) {
  if (count === "all") return resolveTarget(target).length;
  return count;
}

function compareNumber(left, op, right) {
  if (op === "=") return left === right;
  if (op === ">") return left > right;
  if (op === "<") return left < right;
  if (op === ">=") return left >= right;
  if (op === "<=") return left <= right;
  return false;
}

function opText(op) {
  return {
    "=": "等于",
    ">": "大于",
    "<": "小于",
    ">=": "不少于",
    "<=": "不多于",
  }[op] ?? op;
}

function countOpText(op) {
  return {
    "=": "恰好有",
    ">": "多于",
    "<": "少于",
    ">=": "至少有",
    "<=": "最多有",
  }[op] ?? "恰好有";
}

function targetLabel(target, options = {}) {
  if (options.relative && target.relative) return relativeTargetLabel(target, options);
  if (target.kind === "slot") return slotLabel(slotById(target.slotId));
  if (target.kind === "person") return personTargetLabel(target);
  if (target.kind === "row") return `第 ${target.row + 1} 行`;
  if (target.kind === "column") return `${String.fromCharCode(65 + target.col)} 列`;
  if (target.kind === "neighbors") return `${slotLabel(slotById(target.slotId))}周围（含斜向）`;
  if (target.kind === "orthogonal") return `${slotLabel(slotById(target.slotId))}的正交相邻格`;
  if (target.kind === "diagonal") return `${slotLabel(slotById(target.slotId))}的斜向相邻格`;
  if (target.kind === "direction") return `${slotLabel(slotById(target.slotId))}的${directionText(target.direction)}整条线`;
  if (target.kind === "direct") return `${slotLabel(slotById(target.slotId))}的${directionText(target.direction)}相邻一格`;
  if (target.kind === "commonNeighbors") {
    if (target.slotId === target.anchorSlotId) return `${slotLabel(slotById(target.slotId))}周围（含斜向）`;
    return `${slotLabel(slotById(target.slotId))}与${slotLabel(slotById(target.anchorSlotId))}的共同邻居`;
  }
  if (target.kind === "between") {
    if (target.slotId === target.anchorSlotId) return "无有效间隔";
    return `${slotLabel(slotById(target.slotId))}与${slotLabel(slotById(target.anchorSlotId))}之间的格子`;
  }
  if (target.kind === "group") {
    const labels = target.targets.filter((item) => resolveTarget(item).length > 0).map((item) => targetLabel(item, options)).filter(unique);
    return labels.length > 0 ? `这些范围合并后（${labels.join("、")}）` : "这些有效范围";
  }
  if (target.kind === "corners") return "四个角";
  if (target.kind === "edges") return "边缘格";
  if (target.kind === "center") return BOARD_SLOTS.filter(isCenter).length === 1 ? "中心格" : "中心区域";
  if (target.kind === "all") return "全局所有格";
  if (target.kind === "cross") return hasSingleCenterAxis() ? "中心十字" : "中心横纵区域";
  if (target.kind === "mainDiagonal") return ROWS === COLS ? "左上到右下对角线" : "左上主斜线";
  if (target.kind === "antiDiagonal") return ROWS === COLS ? "右上到左下对角线" : "右上副斜线";
  return "这些格子";
}

function relativeTargetLabel(target, options = {}) {
  if (target.kind === "row") return "本卡所在行";
  if (target.kind === "column") return "本卡所在列";
  if (target.kind === "neighbors") return "本卡周围（含斜向）";
  if (target.kind === "orthogonal") return "本卡的正交相邻格";
  if (target.kind === "diagonal") return "本卡的斜向相邻格";
  if (target.kind === "direction") return `本卡的${directionText(target.direction)}整条线`;
  if (target.kind === "direct") return `本卡的${directionText(target.direction)}相邻一格`;
  if (target.kind === "commonNeighbors") {
    if (target.slotId === target.anchorSlotId) return "本卡周围（含斜向）";
    return `本卡与${slotLabel(slotById(target.anchorSlotId))}的共同邻居`;
  }
  if (target.kind === "between") {
    if (target.slotId === target.anchorSlotId) return "无有效间隔";
    return `本卡与${slotLabel(slotById(target.anchorSlotId))}之间的格子`;
  }
  return targetLabel({ ...target, relative: false }, options);
}

function targetCollectionSubject(targets, options = {}) {
  const labels = targets.filter((target) => resolveTarget(target).length > 0).map((target) => targetLabel(target, options)).filter(unique);
  if (labels.length === 0) return "这些有效范围中";
  if (labels.length === 1) return `${labels[0]}中`;
  return `${labels.join("、")}合并后`;
}

function neighbors(slotId) {
  const source = slotById(slotId);
  return BOARD_SLOTS
    .filter((slot) => slot.id !== slotId)
    .filter((slot) => Math.abs(slot.row - source.row) <= 1 && Math.abs(slot.col - source.col) <= 1)
    .map((slot) => slot.id);
}

function directionalNeighbors(slotId, diagonalOnly) {
  const source = slotById(slotId);
  return BOARD_SLOTS
    .filter((slot) => slot.id !== slotId)
    .filter((slot) => {
      const rowDistance = Math.abs(slot.row - source.row);
      const colDistance = Math.abs(slot.col - source.col);
      return diagonalOnly ? rowDistance === 1 && colDistance === 1 : rowDistance + colDistance === 1;
    })
    .map((slot) => slot.id);
}

function directionSlots(slotId, direction) {
  const source = slotById(slotId);
  const delta = {
    up: [-1, 0],
    down: [1, 0],
    left: [0, -1],
    right: [0, 1],
  }[direction];
  if (!delta) return [];
  const ids = [];
  let row = source.row + delta[0];
  let col = source.col + delta[1];
  while (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
    ids.push(BOARD_SLOTS.find((slot) => slot.row === row && slot.col === col).id);
    row += delta[0];
    col += delta[1];
  }
  return ids;
}

function commonNeighbors(slotId, anchorSlotId) {
  const left = new Set(neighbors(slotId));
  return neighbors(anchorSlotId).filter((id) => left.has(id));
}

function betweenSlots(slotId, anchorSlotId) {
  const source = slotById(slotId);
  const anchor = slotById(anchorSlotId);
  if (!source || !anchor || source.id === anchor.id) return [];
  const rowDelta = Math.sign(anchor.row - source.row);
  const colDelta = Math.sign(anchor.col - source.col);
  const sameRow = source.row === anchor.row;
  const sameCol = source.col === anchor.col;
  const sameDiagonal = Math.abs(anchor.row - source.row) === Math.abs(anchor.col - source.col);
  if (!sameRow && !sameCol && !sameDiagonal) return [];

  const ids = [];
  let row = source.row + rowDelta;
  let col = source.col + colDelta;
  while (row !== anchor.row || col !== anchor.col) {
    ids.push(BOARD_SLOTS.find((slot) => slot.row === row && slot.col === col).id);
    row += rowDelta;
    col += colDelta;
  }
  return ids;
}

function isConnected(ids) {
  if (ids.length <= 1) return true;
  const target = new Set(ids);
  const seen = new Set([ids[0]]);
  const queue = [ids[0]];
  while (queue.length) {
    const current = queue.shift();
    for (const next of directionalNeighbors(current, false)) {
      if (target.has(next) && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen.size === target.size;
}

function middleIndexes(size) {
  const lower = Math.floor((size - 1) / 2);
  const upper = Math.ceil((size - 1) / 2);
  return lower === upper ? [lower] : [lower, upper];
}

function hasSingleCenterAxis() {
  return middleIndexes(ROWS).length === 1 && middleIndexes(COLS).length === 1;
}

function hasUniqueExtremeNeighborCount(slotId, verdict, mode, assignment) {
  const counts = BOARD_SLOTS.map((slot) => ({
    slotId: slot.id,
    count: countInTarget({ kind: "neighbors", slotId: slot.id }, verdict, assignment),
  }));
  const extreme = mode === "most" ? Math.max(...counts.map((item) => item.count)) : Math.min(...counts.map((item) => item.count));
  return counts.filter((item) => item.count === extreme).length === 1 && counts.find((item) => item.slotId === slotId)?.count === extreme;
}

function renderInstantiatedClue(clue, options = {}) {
  const label = (target) => targetLabel(target, options);
  if (clue.type === "count" && resolveTarget(clue.target).length === 1 && clue.op === "=" && clue.count === 1) return `${label(clue.target)}是${verdictText(clue.verdict)}`;
  if (clue.type === "count" && resolveTarget(clue.target).length === 1 && clue.count === 0 && ["=", "<="].includes(clue.op)) return `${label(clue.target)}是${verdictText(oppositeVerdict(clue.verdict))}`;
  if (clue.type === "count" && clue.count === 0 && ["=", "<="].includes(clue.op)) return `${label(clue.target)}中没有${verdictText(clue.verdict)}`;
  if (clue.type === "count") return `${label(clue.target)}${countOpText(clue.op)}${clue.count}个${verdictText(clue.verdict)}`;
  if (clue.type === "parity") return `${label(clue.target)}中有${clue.parity === "odd" ? "奇数" : "偶数"}个${verdictText(clue.verdict)}`;
  if (clue.type === "compare") {
    return `${label(clue.left.target)}的${verdictText(clue.left.verdict)}数量${opText(clue.op)}${label(clue.right.target)}的${verdictText(clue.right.verdict)}数量`;
  }
  if (clue.type === "majority") {
    if (resolveTarget(clue.target).length === 1) return `${label(clue.target)}是${verdictText(clue.verdict)}`;
    return `${label(clue.target)}中${verdictText(clue.verdict)}比${verdictText(oppositeVerdict(clue.verdict))}更多`;
  }
  if (clue.type === "exactOne") return `${targetCollectionSubject(clue.targets, options)}恰好1格是${verdictText(clue.verdict)}`;
  if (clue.type === "atLeastOne") return `${targetCollectionSubject(clue.targets, options)}至少1格是${verdictText(clue.verdict)}`;
  if (clue.type === "notAllSame") return `${targetCollectionSubject(clue.targets, options)}不是同一阵营`;
  if (clue.type === "pair") return pairClueText(clue, options).replace(/。$/, "");
  if (clue.type === "connected") return `${label(clue.target)}里至少2个${verdictText(clue.verdict)}且正交连通`;
  if (clue.type === "extremeNeighbors") return `本卡周围拥有${extremeText(clue.mode)}的${verdictText(clue.verdict)}邻居数量`;
  return "该线索可成立";
}

function unique(value, index, items) {
  return items.indexOf(value) === index;
}

function sameIdSet(left, right) {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((id) => rightSet.has(id));
}

function directionText(direction) {
  return {
    up: "正上方",
    down: "正下方",
    left: "正左方",
    right: "正右方",
  }[direction] ?? direction;
}

function pairClueText(clue, options = {}) {
  const label = targetLabel(clue.target, options);
  if (clue.relation === "same") return `${label}与本卡身份相同。`;
  if (clue.relation === "different") return `${label}与本卡身份不同。`;
  if (clue.relation === "xorGood") return `${label}和本卡恰好一个是好人。`;
  return `${label}与本卡存在关系。`;
}

function extremeText(mode) {
  return mode === "most" ? "唯一最多" : "唯一最少";
}

function oppositeVerdict(verdict) {
  return verdict === "good" ? "bad" : "good";
}

function clueCard(id, name, role, verdict, clueSpec, extra = {}) {
  return { id, name, role, verdict, clueSpec, ...extra };
}

function identityCard(id, name, role, verdict) {
  return { id, name, role, verdict, reusable: true, clueSpec: { type: "blank" } };
}

function countScope(scope, verdict, count, op = "=") {
  return { type: "count", scope, verdict, count, op };
}

function rowCount(verdict, count) {
  return countScope("row", verdict, count);
}

function columnCount(verdict, count) {
  return countScope("column", verdict, count);
}

function neighborsCount(verdict, count) {
  return countScope("neighbors", verdict, count);
}

function cornersCount(verdict, count) {
  return countScope("corners", verdict, count);
}

function edgesCount(verdict, count) {
  return countScope("edges", verdict, count);
}

function parityScope(scope, verdict, parity) {
  return { type: "parity", scope, verdict, parity };
}

function compareScopeCounts(leftScope, leftVerdict, rightScope, rightVerdict, op) {
  return {
    type: "compare",
    left: { scope: leftScope, verdict: leftVerdict },
    op,
    right: { scope: rightScope, verdict: rightVerdict },
  };
}

function compareScopes(leftScope, rightScope, verdict, op) {
  return compareScopeCounts(leftScope, verdict, rightScope, verdict, op);
}

function rowScope(row) {
  return { kind: "row", row };
}

function columnScope(col) {
  return { kind: "column", col };
}

function directionScope(direction) {
  return { kind: "direction", direction };
}

function directScope(direction) {
  return { kind: "direct", direction };
}

function slotScope(slotId) {
  return { kind: "slot", slotId };
}

function commonNeighborsScope(anchorSlotId) {
  return { kind: "commonNeighbors", anchorSlotId };
}

function betweenScope(anchorSlotId) {
  return { kind: "between", anchorSlotId };
}

function groupScope(scopes) {
  return { kind: "group", scopes };
}

function cardById(id, cards) {
  return cards.find((card) => card.id === id);
}

function personById(id) {
  return BOARD_PEOPLE.find((person) => person.id === id);
}

function personBySlotId(slotId) {
  return BOARD_PEOPLE.find((person) => person.slotId === slotId);
}

function slotById(id) {
  return BOARD_SLOTS.find((slot) => slot.id === id);
}

function slotLabel(slot) {
  if (!slot) return "无效格";
  return `第${slot.row + 1}行 ${String.fromCharCode(65 + slot.col)}列`;
}

function verdictText(verdict) {
  return verdict === "bad" ? "坏人" : "好人";
}

function clueTypeText(type) {
  return {
    blank: "白板",
    count: "数量",
    parity: "奇偶",
    compare: "比较",
    majority: "多数",
    exactOne: "恰一",
    atLeastOne: "至少一",
    notAllSame: "不同阵营",
    pair: "关系",
    connected: "连通",
    extremeNeighbors: "唯一极值",
    ifThen: "条件",
  }[type] ?? "线索";
}

function isCorner(slot) {
  return (slot.row === 0 || slot.row === ROWS - 1) && (slot.col === 0 || slot.col === COLS - 1);
}

function isEdge(slot) {
  return slot.row === 0 || slot.row === ROWS - 1 || slot.col === 0 || slot.col === COLS - 1;
}

function isCenter(slot) {
  return middleIndexes(ROWS).includes(slot.row) && middleIndexes(COLS).includes(slot.col);
}

createRoot(document.getElementById("root")).render(<App />);
