/**
 * 慢慢长大 · 安心陪伴小站 - 交互逻辑
 */

(function () {
  const DATA = window.PREGNANCY_DATA;
  if (!DATA) return;

  const CHECKLIST_STORAGE_KEY = "warm_pregnancy_checklist_v1";

  // 工具函数：解析 YYYY-MM-DD 为本地零点 Date
  function parseLocalDate(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDateCN(date) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }

  function formatMonthDay(date) {
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }

  function addDays(baseDate, days) {
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + Math.round(days));
    return d;
  }

  // 计算孕周与预产期
  function calcPregnancyProgress() {
    const lmp = parseLocalDate(DATA.profile.estimatedLmpDate);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.max(0, Math.floor((today - lmp) / (1000 * 60 * 60 * 24)));
    const totalDays = 280;

    const weeks = Math.floor(diffDays / 7);
    const remainDays = diffDays % 7;
    const daysLeft = Math.max(0, totalDays - diffDays);
    const percent = Math.min(100, Math.max(1, Math.round((diffDays / totalDays) * 100)));
    const edd = addDays(lmp, totalDays);

    let trimester = "孕早期 · 稳稳扎根中";
    if (weeks >= 14 && weeks < 28) {
      trimester = "孕中期 · 舒适蜜月期";
    } else if (weeks >= 28) {
      trimester = "孕晚期 · 期待见面中";
    }

    return {
      lmp,
      today,
      diffDays,
      weeks,
      remainDays,
      daysLeft,
      percent,
      edd,
      trimester
    };
  }

  const progress = calcPregnancyProgress();

  // 找到最接近当前孕周的 weeklyGuide 索引
  function findDefaultWeekIndex() {
    let bestIdx = 0;
    let minGap = Infinity;
    DATA.weeklyGuide.forEach((item, idx) => {
      const gap = Math.abs(item.week - progress.weeks);
      if (gap < minGap) {
        minGap = gap;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  let currentGuideIndex = findDefaultWeekIndex();
  let activeFaqCategory = "全部";
  let openFaqIds = new Set(["faq-dydrogesterone"]);
  let activeFoodLevel = "all";
  let foodSearchQuery = "";

  // ---------------- 顶部与首页基础渲染 ----------------
  function renderHeaderAndHero() {
    document.getElementById("siteTitle").textContent = DATA.profile.siteTitle;
    const weekDays = ["日", "一", "二", "三", "四", "五", "六"];
    document.getElementById("todayDateText").textContent =
      `${formatDateCN(progress.today)} · 星期${weekDays[progress.today.getDay()]}`;

    document.getElementById("trimesterPill").textContent = progress.trimester;
    document.getElementById("heroGreeting").textContent = DATA.profile.heroGreeting;
    document.getElementById("heroSubNote").textContent = DATA.profile.heroSubNote;

    const weekText =
      progress.remainDays > 0
        ? `${progress.weeks} 周 + ${progress.remainDays} 天`
        : `${progress.weeks} 周`;
    document.getElementById("currentWeekDisplay").textContent = weekText;
    document.getElementById("daysLeftDisplay").textContent = `约 ${progress.daysLeft} 天`;
    document.getElementById("pregnancyProgressFill").style.width = `${progress.percent}%`;
    document.getElementById("progressPercentText").textContent = `旅程已完成 ${progress.percent}%`;
    document.getElementById("eddText").textContent = `推算预产期：${formatDateCN(progress.edd)}`;
    document.getElementById("eddNoteText").textContent = DATA.profile.eddNote;
    document.getElementById("disclaimerText").textContent = DATA.profile.disclaimer;
  }

  // ---------------- 宝宝每周成长陪伴卡 ----------------
  function renderWeeklyGuide() {
    const guide = DATA.weeklyGuide[currentGuideIndex];
    const isCurrent = currentGuideIndex === findDefaultWeekIndex();

    document.getElementById("babyWeekTitle").textContent = isCurrent
      ? `第 ${guide.week} 周的小宝贝（当前阶段）`
      : `第 ${guide.week} 周的小宝贝`;
    document.getElementById("babyEmoji").textContent = guide.emoji;
    document.getElementById("babyFruit").textContent = guide.fruit;
    document.getElementById("babySizeText").textContent = guide.sizeText;
    document.getElementById("babyDoingText").textContent = guide.babyDoing;
    document.getElementById("momBodyText").textContent = guide.momBody;

    const tipsEl = document.getElementById("weeklyTipsList");
    tipsEl.innerHTML = guide.tips.map((tip) => `<li>${tip}</li>`).join("");

    document.getElementById("prevWeekBtn").disabled = currentGuideIndex === 0;
    document.getElementById("nextWeekBtn").disabled =
      currentGuideIndex === DATA.weeklyGuide.length - 1;
  }

  // ---------------- 首页：下一站产检预告 ----------------
  function renderHomeNextStop() {
    const nextStop =
      DATA.upcomingSchedule.find((item) => item.endWeek >= progress.weeks) ||
      DATA.upcomingSchedule[0];

    const startDate = addDays(progress.lmp, nextStop.startWeek * 7);
    const endDate = addDays(progress.lmp, nextStop.endWeek * 7);
    const estRange = `大约 ${formatMonthDay(startDate)} ～ ${formatMonthDay(endDate)}`;

    const el = document.getElementById("homeNextStopCard");
    el.innerHTML = `
      <div class="card-header-row" style="margin-bottom: 6px;">
        <div>
          <span class="section-eyebrow">下一站产检预告</span>
          <h2 class="card-title">${nextStop.title}</h2>
        </div>
        <button type="button" class="text-link-btn" data-jump-tab="checkups" data-subtab="schedule">完整日程 →</button>
      </div>
      <div class="next-stop-date">🗓️ ${nextStop.weekRange}（${estRange}）</div>
      <p style="margin: 0 0 10px; font-size: 13.8px; color: var(--text-secondary);">${nextStop.whatIsIt}</p>
      <div class="reassure-note">💚 ${nextStop.reassure}</div>
    `;
  }

  // ---------------- 首页：3 条当前最关心的安心问答 ----------------
  function renderHomeFeaturedFaq() {
    const featured = DATA.reassuranceFaq.filter((item) => item.featured).slice(0, 3);
    const container = document.getElementById("homeFeaturedFaq");
    container.innerHTML = featured
      .map(
        (item) => `
        <button type="button" class="mini-faq-item" data-open-faq="${item.id}">
          <div class="mini-faq-q">Q：${item.question}</div>
          <div class="mini-faq-a">${item.shortAnswer}</div>
        </button>
      `
      )
      .join("");
  }

  // ---------------- 产检日程列表 ----------------
  function renderScheduleList() {
    const container = document.getElementById("scheduleList");
    let markedNext = false;

    container.innerHTML = DATA.upcomingSchedule
      .map((item) => {
        const isNext = !markedNext && item.endWeek >= progress.weeks;
        if (isNext) markedNext = true;

        const startDate = addDays(progress.lmp, item.startWeek * 7);
        const endDate = addDays(progress.lmp, item.endWeek * 7);
        const dateText = `推算参考：${formatMonthDay(startDate)} ～ ${formatMonthDay(endDate)}`;

        return `
          <article class="schedule-card ${isNext ? "is-next" : ""}">
            <div class="schedule-top">
              <span class="schedule-week-pill">${isNext ? "★ 下一站 · " : ""}${item.weekRange}</span>
              <span class="schedule-est-date">${dateText}</span>
            </div>
            <h3 class="schedule-title">${item.title}</h3>
            <p class="schedule-desc">${item.whatIsIt}</p>
            <div class="prep-box">
              <div class="prep-box-title">🎒 去之前准备什么（省心避坑）</div>
              <ul>
                ${item.prepare.map((p) => `<li>${p}</li>`).join("")}
              </ul>
            </div>
            <div class="reassure-note">🌿 安心小贴士：${item.reassure}</div>
          </article>
        `;
      })
      .join("");
  }

  // ---------------- 15 天成长对比 + 前三次产检档案 ----------------
  function renderHistorySection() {
    const gc = DATA.growthComparison;
    const compareEl = document.getElementById("growthCompareCard");
    compareEl.innerHTML = `
      <div class="growth-header">
        <div>
          <span class="section-eyebrow">看得见的稳稳成长</span>
          <h3 class="card-title">15 天里宝宝长大了这么多！</h3>
        </div>
        <span class="growth-dates">${gc.fromDate} → ${gc.toDate}</span>
      </div>
      ${gc.items
        .map(
          (row) => `
          <div class="growth-row">
            <div class="growth-row-top">
              <strong>${row.label}</strong>
              <span class="growth-note">${row.note}</span>
            </div>
            <div class="compare-bars">
              <div class="bar-line">
                <span>${row.before}</span>
                <div class="bar-track"><div class="bar-before" style="width:${row.percentBefore}%"></div></div>
              </div>
              <div class="bar-line">
                <strong>${row.after}</strong>
                <div class="bar-track"><div class="bar-after" style="width:${row.percentAfter}%"></div></div>
              </div>
            </div>
          </div>
        `
        )
        .join("")}
    `;

    const timelineEl = document.getElementById("historyTimeline");
    timelineEl.innerHTML = DATA.checkupHistory
      .map(
        (rec) => `
        <article class="history-card">
          <div class="history-meta">
            <span class="history-step">${rec.stepLabel}</span>
            <span class="mood-badge ${rec.moodType === "warm" ? "warm" : ""}">${rec.moodBadge}</span>
          </div>
          <div class="history-date-line">📅 ${rec.date} · ${rec.gestationalTag}</div>
          <h3 class="history-title">${rec.title}</h3>
          <p class="history-summary">${rec.summary}</p>
          <div class="metrics-grid">
            ${rec.metrics
              .map(
                (m) => `
                <div class="metric-item">
                  <div>
                    <div class="metric-name">${m.name}</div>
                    <div class="metric-val">${m.value}</div>
                  </div>
                  <span class="metric-status ${m.tone}">${m.status}</span>
                </div>
              `
              )
              .join("")}
          </div>
          <div class="plain-explain">
            <strong>💬 大白话解读：</strong>${rec.plainExplain}
          </div>
          <p class="gentle-tip-line">✨ ${rec.gentleTip}</p>
        </article>
      `
      )
      .join("");
  }

  // ---------------- 安心百科渲染 ----------------
  function renderFaqSection() {
    const categories = ["全部", ...new Set(DATA.reassuranceFaq.map((i) => i.category))];
    const chipsEl = document.getElementById("faqCategoryChips");
    chipsEl.innerHTML = categories
      .map(
        (cat) => `
        <button type="button" class="chip-btn ${cat === activeFaqCategory ? "active" : ""}" data-faq-cat="${cat}">
          ${cat}
        </button>
      `
      )
      .join("");

    const filtered =
      activeFaqCategory === "全部"
        ? DATA.reassuranceFaq
        : DATA.reassuranceFaq.filter((i) => i.category === activeFaqCategory);

    const listEl = document.getElementById("faqList");
    listEl.innerHTML = filtered
      .map((item) => {
        const isOpen = openFaqIds.has(item.id);
        return `
          <article class="faq-card ${item.featured ? "featured" : ""} ${isOpen ? "open" : ""}" id="card-${item.id}">
            <span class="faq-cat">${item.category}</span>
            <button type="button" class="faq-q-btn" data-toggle-faq="${item.id}" aria-expanded="${isOpen}">
              <span class="faq-q-text">${item.question}</span>
              <span class="faq-chevron">⌄</span>
            </button>
            <p class="faq-short">${item.shortAnswer}</p>
            <div class="faq-detail">
              <div class="zone-box normal">
                <div class="zone-title">🌿 为什么不用太担心（正常与科普）</div>
                <ul>
                  ${item.normalZone.map((n) => `<li>${n}</li>`).join("")}
                </ul>
              </div>
              <div class="zone-box doctor">
                <div class="zone-title">🩺 什么时候需要联系医生</div>
                <div>${item.doctorZone}</div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // ---------------- 「能不能吃」温柔速查渲染 ----------------
  function renderFoodGuide() {
    const noteEl = document.getElementById("foodGuideNoteText");
    if (noteEl && DATA.foodGuideNote) {
      noteEl.textContent = `💚 ${DATA.foodGuideNote}`;
    }

    const levelOptions = [
      { key: "all", label: "全部" },
      { key: "safe", label: "🌿 放心吃" },
      { key: "moderate", label: "🌤️ 适量浅尝" },
      { key: "avoid", label: "🫧 尽量避开" }
    ];

    const chipsEl = document.getElementById("foodLevelChips");
    chipsEl.innerHTML = levelOptions
      .map(
        (opt) => `
        <button type="button" class="chip-btn ${opt.key === activeFoodLevel ? "active" : ""}" data-food-level="${opt.key}">
          ${opt.label}
        </button>
      `
      )
      .join("");

    const q = foodSearchQuery.trim().toLowerCase();
    const filtered = (DATA.foodGuide || []).filter((item) => {
      const levelOk = activeFoodLevel === "all" || item.level === activeFoodLevel;
      if (!levelOk) return false;
      if (!q) return true;
      const haystack = `${item.name} ${item.keywords} ${item.tip}`.toLowerCase();
      return haystack.includes(q);
    });

    const listEl = document.getElementById("foodList");
    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="food-empty">
          暂时没搜到“${foodSearchQuery.trim()}”～<br/>
          一般新鲜、彻底煮熟、不过敏的家常食物适量吃都没关系；拿不准的也可以下次产检顺便问医生哦。
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (item) => `
        <article class="food-card">
          <div class="food-card-top">
            <h3 class="food-name">${item.name}</h3>
            <span class="food-badge ${item.level}">${item.levelLabel}</span>
          </div>
          <p class="food-tip">${item.tip}</p>
        </article>
      `
      )
      .join("");
  }

  // ---------------- 准备清单（localStorage 持久化） ----------------
  function loadCheckedSet() {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (e) {
      return new Set();
    }
  }

  function saveCheckedSet(set) {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify([...set]));
    } catch (e) {
      // 忽略无痕模式存储限制
    }
  }

  let checkedSet = loadCheckedSet();

  function renderChecklist() {
    const allItems = DATA.checklists.flatMap((g) => g.items);
    const doneCount = allItems.filter((i) => checkedSet.has(i.id)).length;
    const totalCount = allItems.length;
    const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

    document.getElementById("checklistProgressText").textContent =
      `已完成 ${doneCount} / ${totalCount} 项`;
    document.getElementById("checklistProgressFill").style.width = `${pct}%`;

    const container = document.getElementById("checklistGroups");
    container.innerHTML = DATA.checklists
      .map(
        (group) => `
        <article class="checklist-group-card">
          <h3 class="checklist-group-title">${group.groupTitle}</h3>
          <p class="checklist-group-hint">${group.groupHint}</p>
          <div>
            ${group.items
              .map((item) => {
                const isChecked = checkedSet.has(item.id);
                return `
                  <label class="check-item ${isChecked ? "checked" : ""}">
                    <input type="checkbox" data-check-id="${item.id}" ${isChecked ? "checked" : ""} />
                    <span>${item.text}</span>
                  </label>
                `;
              })
              .join("")}
          </div>
        </article>
      `
      )
      .join("");
  }

  // ---------------- Tab 与子 Tab 切换 ----------------
  function switchTab(tabName, options = {}) {
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.tab === tabName);
    });
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    if (tabName === "checkups" && options.subtab) {
      switchSubtab(options.subtab);
    }
    if (tabName === "faq" && options.faqtab) {
      switchFaqSubtab(options.faqtab);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchSubtab(subtabName) {
    document.querySelectorAll(".seg-btn[data-subtab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.subtab === subtabName);
    });
    document.querySelectorAll(".sub-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `subpanel-${subtabName}`);
    });
  }

  function switchFaqSubtab(faqtabName) {
    document.querySelectorAll(".faq-seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.faqtab === faqtabName);
    });
    document.querySelectorAll(".faq-sub-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `faqpanel-${faqtabName}`);
    });
  }

  // ---------------- 一分钟深呼吸放松引导 ----------------
  let breathTimer = null;
  let breathRunning = false;

  const breathModal = document.getElementById("breathModal");
  const breathRing = document.getElementById("breathRing");
  const breathPhaseText = document.getElementById("breathPhaseText");
  const breathTimerText = document.getElementById("breathTimerText");
  const breathAffirmation = document.getElementById("breathAffirmation");
  const toggleBreathRunBtn = document.getElementById("toggleBreathRunBtn");

  function stopBreathing(resetUI = true) {
    if (breathTimer) {
      clearTimeout(breathTimer);
      breathTimer = null;
    }
    breathRunning = false;
    breathRing.className = "breath-ring";
    if (resetUI) {
      breathPhaseText.textContent = "准备开始";
      breathTimerText.textContent = "4 · 4 · 6";
      breathAffirmation.textContent = "宝宝很安全，你已经做得非常好了。";
      toggleBreathRunBtn.textContent = "开始 3 轮深呼吸";
    }
  }

  function startBreathing() {
    stopBreathing(false);
    breathRunning = true;
    toggleBreathRunBtn.textContent = "停止练习";

    const steps = [
      { cls: "inhale", label: "慢慢吸气", sec: 4, msg: "吸进温暖与平静…" },
      { cls: "hold", label: "轻轻停留", sec: 4, msg: "感受肩膀慢慢放松…" },
      { cls: "exhale", label: "缓缓呼气", sec: 6, msg: "把担心和紧绷都吐出去…" }
    ];

    const totalRounds = 3;
    let round = 0;
    let stepIdx = 0;

    function runStep() {
      if (!breathRunning) return;
      if (round >= totalRounds) {
        stopBreathing(false);
        breathPhaseText.textContent = "完成啦 🌿";
        breathTimerText.textContent = "心静下来了吗";
        breathAffirmation.textContent = "很棒！每一次放松，宝宝都能感受到你的温柔。";
        toggleBreathRunBtn.textContent = "再来 3 轮";
        return;
      }

      const step = steps[stepIdx];
      breathRing.className = `breath-ring ${step.cls}`;
      breathPhaseText.textContent = step.label;
      breathAffirmation.textContent = step.msg;

      let left = step.sec;
      breathTimerText.textContent = `第 ${round + 1}/${totalRounds} 轮 · ${left} 秒`;

      function tick() {
        if (!breathRunning) return;
        left -= 1;
        if (left > 0) {
          breathTimerText.textContent = `第 ${round + 1}/${totalRounds} 轮 · ${left} 秒`;
          breathTimer = setTimeout(tick, 1000);
        } else {
          stepIdx += 1;
          if (stepIdx >= steps.length) {
            stepIdx = 0;
            round += 1;
          }
          runStep();
        }
      }

      breathTimer = setTimeout(tick, 1000);
    }

    runStep();
  }

  function openBreathModal() {
    breathModal.hidden = false;
    stopBreathing(true);
  }

  function closeBreathModal() {
    stopBreathing(true);
    breathModal.hidden = true;
  }

  // ---------------- 全局事件绑定 ----------------
  function bindEvents() {
    // 底部导航
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // 产检子切换
    document.querySelectorAll(".seg-btn[data-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => switchSubtab(btn.dataset.subtab));
    });

    // 安心百科子切换（问答 / 能不能吃）
    document.querySelectorAll(".faq-seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchFaqSubtab(btn.dataset.faqtab));
    });

    // 能不能吃搜索框
    const foodSearchInput = document.getElementById("foodSearchInput");
    if (foodSearchInput) {
      foodSearchInput.addEventListener("input", (e) => {
        foodSearchQuery = e.target.value;
        renderFoodGuide();
      });
    }

    // 孕周切换
    document.getElementById("prevWeekBtn").addEventListener("click", () => {
      if (currentGuideIndex > 0) {
        currentGuideIndex -= 1;
        renderWeeklyGuide();
      }
    });
    document.getElementById("nextWeekBtn").addEventListener("click", () => {
      if (currentGuideIndex < DATA.weeklyGuide.length - 1) {
        currentGuideIndex += 1;
        renderWeeklyGuide();
      }
    });
    document.getElementById("resetWeekBtn").addEventListener("click", () => {
      currentGuideIndex = findDefaultWeekIndex();
      renderWeeklyGuide();
    });

    // 页面内跳转与委托事件
    document.addEventListener("click", (e) => {
      const jumpBtn = e.target.closest("[data-jump-tab]");
      if (jumpBtn) {
        const tab = jumpBtn.dataset.jumpTab;
        const subtab = jumpBtn.dataset.subtab || (tab === "checkups" ? "history" : undefined);
        const faqtab = jumpBtn.dataset.faqtab;
        switchTab(tab, { subtab, faqtab });
        return;
      }

      const openFaqBtn = e.target.closest("[data-open-faq]");
      if (openFaqBtn) {
        const faqId = openFaqBtn.dataset.openFaq;
        activeFaqCategory = "全部";
        openFaqIds.add(faqId);
        renderFaqSection();
        switchTab("faq", { faqtab: "qa" });
        setTimeout(() => {
          const target = document.getElementById(`card-${faqId}`);
          if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 120);
        return;
      }

      const catBtn = e.target.closest("[data-faq-cat]");
      if (catBtn) {
        activeFaqCategory = catBtn.dataset.faqCat;
        renderFaqSection();
        return;
      }

      const foodLevelBtn = e.target.closest("[data-food-level]");
      if (foodLevelBtn) {
        activeFoodLevel = foodLevelBtn.dataset.foodLevel;
        renderFoodGuide();
        return;
      }

      const toggleFaqBtn = e.target.closest("[data-toggle-faq]");
      if (toggleFaqBtn) {
        const id = toggleFaqBtn.dataset.toggleFaq;
        if (openFaqIds.has(id)) {
          openFaqIds.delete(id);
        } else {
          openFaqIds.add(id);
        }
        renderFaqSection();
      }
    });

    // 清单勾选
    document.addEventListener("change", (e) => {
      const box = e.target.closest("[data-check-id]");
      if (!box) return;
      const id = box.dataset.checkId;
      if (box.checked) {
        checkedSet.add(id);
      } else {
        checkedSet.delete(id);
      }
      saveCheckedSet(checkedSet);
      renderChecklist();
    });

    // 深呼吸弹窗
    document.getElementById("openBreathBtn").addEventListener("click", openBreathModal);
    document.getElementById("faqBreathBtn").addEventListener("click", openBreathModal);
    document.getElementById("closeBreathBtn").addEventListener("click", closeBreathModal);
    breathModal.addEventListener("click", (e) => {
      if (e.target === breathModal) closeBreathModal();
    });
    toggleBreathRunBtn.addEventListener("click", () => {
      if (breathRunning) {
        stopBreathing(true);
      } else {
        startBreathing();
      }
    });
  }

  // 初始化渲染
  renderHeaderAndHero();
  renderWeeklyGuide();
  renderHomeNextStop();
  renderHomeFeaturedFaq();
  renderScheduleList();
  renderHistorySection();
  renderFaqSection();
  renderFoodGuide();
  renderChecklist();
  bindEvents();
})();
