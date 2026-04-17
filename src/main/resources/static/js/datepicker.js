/**
 * Toast UI DatePicker 공통 모듈
 *
 * 사용예시:
 * - 단일: toast.draw.datepicker.create('startDt');
 * - 범위: toast.draw.datepicker.createRange('startDt', 'endDt');
 */
window.toast = window.toast || {};
toast.draw = toast.draw || {};
toast.draw.datepicker = {};
toast.draw.datepicker.index = {};

const isDatepickerPortalMode = (options = {}) => options.portal === true;

const ensureDatepickerWrapper = (el) => {
  let wrapper = el.parentNode;
  if (!wrapper.classList.contains("datepicker")) {
    wrapper = document.createElement("div");
    wrapper.className = "datepicker";
    el.parentNode.insertBefore(wrapper, el);
    wrapper.appendChild(el);
  }
  el.setAttribute("autocomplete", "off");
  return wrapper;
};

const ensureDatepickerContainer = (target, wrapper, options = {}) => {
  let container = document.getElementById(target + "-container");
  if (!container) {
    container = document.createElement("div");
    container.id = target + "-container";
  }
  container.classList.add("datepicker-container");

  const usePortal = isDatepickerPortalMode(options);
  const desiredParent = usePortal ? document.body : wrapper;
  if (container.parentNode !== desiredParent) {
    desiredParent.appendChild(container);
  }

  if (usePortal) {
    container.dataset.datepickerPortal = "Y";
    container.style.position = "fixed";
    container.style.left = "0px";
    container.style.top = "0px";
    container.style.zIndex = "10050";
    container.style.width = "0px";
    container.style.height = "0px";
  } else {
    delete container.dataset.datepickerPortal;
    container.style.position = "";
    container.style.left = "";
    container.style.top = "";
    container.style.zIndex = "";
    container.style.width = "";
    container.style.height = "";
  }

  return container;
};

const positionDatepickerPortal = (el, container) => {
  if (!el || !container || container.dataset.datepickerPortal !== "Y") return;

  const rect = el.getBoundingClientRect();
  const popup = container.querySelector(".tui-datepicker");
  const popupWidth = popup?.offsetWidth || 220;
    const popupHeight = popup?.offsetHeight || 280;
    const popupOffsetTop = popup ? (parseFloat(window.getComputedStyle(popup).top) || 0) : 0;
    const gap = 0;

    let left = rect.left;
    let top = rect.bottom + gap - popupOffsetTop;

  if (left + popupWidth > window.innerWidth - 8) {
    left = Math.max(8, window.innerWidth - popupWidth - 8);
  }

  if (
    top + popupHeight + gap > window.innerHeight &&
    rect.top > popupHeight + gap
  ) {
        top = Math.max(8, rect.top - popupHeight - gap - popupOffsetTop);
    }

  container.style.left = `${Math.round(left)}px`;
  container.style.top = `${Math.round(top)}px`;
};

const createPortalRepositionHandlers = (el, container) => {
  if (container.__portalRepositionHandlers) return container.__portalRepositionHandlers;

  let rafId = null;
  const run = () => {
    rafId = null;
    positionDatepickerPortal(el, container);
  };

  const request = () => {
    if (!el?.isConnected || !container?.isConnected) return;
    if (container.dataset.datepickerPortal !== "Y") return;

    if (rafId != null) return;
    rafId = requestAnimationFrame(() => {
      run();
    });
  };

  const burst = () => {
    request();
    requestAnimationFrame(request);
    setTimeout(request, 0);
    setTimeout(request, 120);
  };

  const handlers = { request, burst };
  container.__portalRepositionHandlers = handlers;
  return handlers;
};

const bindDatepickerPortalEvents = (el, container) => {
  if (!el || !container || container.dataset.datepickerPortal !== "Y") return;
  if (container.__portalBound) return;

  const { request, burst } = createPortalRepositionHandlers(el, container);
  const onTransitionLike = (ev) => {
    const target = ev?.target;
    if (!(target instanceof Element)) return;
    if (target === el || target.contains(el)) {
      request();
    }
  };

  el.addEventListener("focus", burst);
  el.addEventListener("click", burst);
  window.addEventListener("resize", request);
  window.addEventListener("scroll", request, true);
  document.addEventListener("transitionend", onTransitionLike, true);
  document.addEventListener("animationend", onTransitionLike, true);

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => {
      request();
    });

    let current = el.parentElement;
    let depth = 0;
    while (current && current !== document.body && depth < 4) {
      observer.observe(current);
      current = current.parentElement;
      depth += 1;
    }
    observer.observe(el);
    container.__portalResizeObserver = observer;
  }

  container.__portalBound = true;
  burst();
};

/**
 * 단일 DatePicker 생성
 * @param {string} target - input 요소의 id (# 없이)
 * @param {object} options - 추가 옵션
 * @returns {DatePicker} DatePicker 인스턴스
 *
 * 사용예시:
 * toast.draw.datepicker.create('startDt');
 * toast.draw.datepicker.create('startDt', { date: new Date(), format: 'yyyy-MM-dd' });
 */
toast.draw.datepicker.create = (target, options = {}) => {
  target = target.replace("#", "");
  const el = document.getElementById(target);
  if (!el) {
    console.error(`DatePicker target not found: ${target}`);
    return null;
  }

  const { portal, ...pickerOptions } = options;
  const wrapper = ensureDatepickerWrapper(el);
  const container = ensureDatepickerContainer(target, wrapper, { portal });

  const defaultOptions = {
    date: pickerOptions.date || null,
    format: pickerOptions.format || "yyyy-MM-dd",
    language: pickerOptions.language || "ko",
    showAlways: false,
    autoClose: true,
    usageStatistics: false,
    input: {
      element: el,
      format: pickerOptions.format || "yyyy-MM-dd",
    },
    ...pickerOptions,
  };

  const datepicker = new tui.DatePicker(container, defaultOptions);
  positionDatepickerPortal(el, container);
  bindDatepickerPortalEvents(el, container);
  toast.draw.datepicker.index[target] = datepicker;

  return datepicker;
};

/**
 * 범위 DatePicker 생성 (시작일 ~ 종료일)
 * @param {string} startTarget - 시작일 input id
 * @param {string} endTarget - 종료일 input id
 * @param {object} options - 추가 옵션
 * @returns {object} { start: DatePicker, end: DatePicker }
 *
 * 사용예시:
 * toast.draw.datepicker.createRange('startDt', 'endDt');
 * toast.draw.datepicker.createRange('startDt', 'endDt', { format: 'yyyy/MM/dd' });
 */
toast.draw.datepicker.createRange = (startTarget, endTarget, options = {}) => {
  startTarget = startTarget.replace("#", "");
  endTarget = endTarget.replace("#", "");

  const startEl = document.getElementById(startTarget);
  const endEl = document.getElementById(endTarget);

  if (!startEl || !endEl) {
    console.error(
      `DatePicker range targets not found: ${startTarget}, ${endTarget}`,
    );
    return null;
  }

  const { portal, ...pickerOptions } = options;
  const startWrapper = ensureDatepickerWrapper(startEl);
  const endWrapper = ensureDatepickerWrapper(endEl);
  const startContainer = ensureDatepickerContainer(startTarget, startWrapper, {
    portal,
  });
  const endContainer = ensureDatepickerContainer(endTarget, endWrapper, {
    portal,
  });

  const format = pickerOptions.format || "yyyy-MM-dd";
  const language = pickerOptions.language || "ko";

  const startPicker = new tui.DatePicker(startContainer, {
    date: pickerOptions.startDate || null,
    format: format,
    language: language,
    showAlways: false,
    autoClose: true,
    usageStatistics: false,
    input: {
      element: startEl,
      format: format,
    },
  });

  const endPicker = new tui.DatePicker(endContainer, {
    date: pickerOptions.endDate || null,
    format: format,
    language: language,
    showAlways: false,
    autoClose: true,
    usageStatistics: false,
    input: {
      element: endEl,
      format: format,
    },
  });

  positionDatepickerPortal(startEl, startContainer);
  bindDatepickerPortalEvents(startEl, startContainer);
  positionDatepickerPortal(endEl, endContainer);
  bindDatepickerPortalEvents(endEl, endContainer);

  // 시작일 선택 시 종료일 최소값 설정
  startPicker.on("change", () => {
    const startDate = startPicker.getDate();
    if (startDate) {
      endPicker.setRanges([[startDate, new Date(2999, 11, 31)]]);
    }
  });

  // 종료일 선택 시 시작일 최대값 설정
  endPicker.on("change", () => {
    const endDate = endPicker.getDate();
    if (endDate) {
      startPicker.setRanges([[new Date(1900, 0, 1), endDate]]);
    }
  });

  toast.draw.datepicker.index[startTarget] = startPicker;
  toast.draw.datepicker.index[endTarget] = endPicker;

  return { start: startPicker, end: endPicker };
};

/**
 * 단일 월 DatePicker 생성
 * @param {string} target - input 요소의 id
 * @param {object} options - 추가 옵션
 * @returns {DatePicker} DatePicker 인스턴스
 *
 * 사용예시:
 * toast.draw.datepicker.createMonth('searchMonth');
 * 값 가져오기: toast.draw.datepicker.getMonthValue('searchMonth') → '2024-01-01'
 */
toast.draw.datepicker.createMonth = (target, options = {}) => {
  target = target.replace("#", "");
  const el = document.getElementById(target);
  if (!el) {
    console.error(`DatePicker target not found: ${target}`);
    return null;
  }

  const { portal, ...pickerOptions } = options;
  const wrapper = ensureDatepickerWrapper(el);
  const container = ensureDatepickerContainer(target, wrapper, { portal });
  const format = pickerOptions.format || "yyyy-MM";

  const defaultOptions = {
    date: pickerOptions.date || null,
    format: format,
    language: pickerOptions.language || "ko",
    showAlways: false,
    autoClose: true,
    usageStatistics: false,
    type: "month",
    input: {
      element: el,
      format: format,
    },
    ...pickerOptions,
  };

  const datepicker = new tui.DatePicker(container, defaultOptions);
  positionDatepickerPortal(el, container);
  bindDatepickerPortalEvents(el, container);
  datepicker._isMonthPicker = true; // 월 picker 표시
  toast.draw.datepicker.index[target] = datepicker;

  return datepicker;
};

/**
 * 월 범위 DatePicker 생성 (시작월 ~ 종료월)
 * @param {string} startTarget - 시작월 input id
 * @param {string} endTarget - 종료월 input id
 * @param {object} options - 추가 옵션
 * @returns {object} { start: DatePicker, end: DatePicker }
 *
 * 사용예시:
 * toast.draw.datepicker.createMonthRange('startMonth', 'endMonth');
 * 값 가져오기: toast.draw.datepicker.getMonthRangeValue('startMonth', 'endMonth')
 *   → { start: '2024-01-01', end: '2024-03-31' }
 */
toast.draw.datepicker.createMonthRange = (
  startTarget,
  endTarget,
  options = {},
) => {
  startTarget = startTarget.replace("#", "");
  endTarget = endTarget.replace("#", "");

  const startEl = document.getElementById(startTarget);
  const endEl = document.getElementById(endTarget);

  if (!startEl || !endEl) {
    console.error(
      `DatePicker range targets not found: ${startTarget}, ${endTarget}`,
    );
    return null;
  }

  const { portal, ...pickerOptions } = options;
  const startWrapper = ensureDatepickerWrapper(startEl);
  const endWrapper = ensureDatepickerWrapper(endEl);
  const startContainer = ensureDatepickerContainer(startTarget, startWrapper, {
    portal,
  });
  const endContainer = ensureDatepickerContainer(endTarget, endWrapper, {
    portal,
  });

  const language = pickerOptions.language || "ko";
  const format = pickerOptions.format || "yyyy-MM";

  const startPicker = new tui.DatePicker(startContainer, {
    date: pickerOptions.startDate || null,
    format: format,
    language: language,
    showAlways: false,
    autoClose: true,
    usageStatistics: false,
    type: "month",
    input: {
      element: startEl,
      format: format,
    },
  });

  const endPicker = new tui.DatePicker(endContainer, {
    date: pickerOptions.endDate || null,
    format: format,
    language: language,
    showAlways: false,
    autoClose: true,
    usageStatistics: false,
    type: "month",
    input: {
      element: endEl,
      format: format,
    },
  });

  positionDatepickerPortal(startEl, startContainer);
  bindDatepickerPortalEvents(startEl, startContainer);
  positionDatepickerPortal(endEl, endContainer);
  bindDatepickerPortalEvents(endEl, endContainer);

  // 시작월 선택 시 종료월 최소값 설정
  startPicker.on("change", () => {
    const startDate = startPicker.getDate();
    if (startDate) {
      endPicker.setRanges([[startDate, new Date(2999, 11, 31)]]);
    }
  });

  // 종료월 선택 시 시작월 최대값 설정
  endPicker.on("change", () => {
    const endDate = endPicker.getDate();
    if (endDate) {
      startPicker.setRanges([[new Date(1900, 0, 1), endDate]]);
    }
  });

  startPicker._isMonthPicker = true;
  endPicker._isMonthPicker = true;
  startPicker._isStartMonth = true;
  endPicker._isEndMonth = true;

  toast.draw.datepicker.index[startTarget] = startPicker;
  toast.draw.datepicker.index[endTarget] = endPicker;

  return { start: startPicker, end: endPicker };
};

/**
 * 월 DatePicker 값 가져오기 (일자 자동 추가)
 * @param {string} target - input id
 * @param {string} dayType - 'first' (1일, 기본값) 또는 'last' (말일)
 * @returns {string} 날짜 문자열 (yyyy-MM-dd)
 *
 * 사용예시:
 * toast.draw.datepicker.getMonthValue('searchMonth') → '2024-01-01'
 * toast.draw.datepicker.getMonthValue('searchMonth', 'last') → '2024-01-31'
 */
toast.draw.datepicker.getMonthValue = (target, dayType = "first") => {
  target = target.replace("#", "");
  const picker = toast.draw.datepicker.index[target];
  if (picker) {
    const date = picker.getDate();
    if (date) {
      const year = date.getFullYear();
      const month = date.getMonth();

      if (dayType === "last") {
        // 해당 월의 마지막 날
        const lastDay = new Date(year, month + 1, 0).getDate();
        return `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      } else {
        // 해당 월의 1일
        return `${year}-${String(month + 1).padStart(2, "0")}-01`;
      }
    }
  }
  return "";
};

/**
 * 월 범위 DatePicker 값 가져오기 (시작월: 1일, 종료월: 말일)
 * @param {string} startTarget - 시작월 input id
 * @param {string} endTarget - 종료월 input id
 * @returns {object} { start: 'yyyy-MM-01', end: 'yyyy-MM-말일' }
 *
 * 사용예시:
 * const range = toast.draw.datepicker.getMonthRangeValue('startMonth', 'endMonth');
 * console.log(range.start); // '2024-01-01'
 * console.log(range.end);   // '2024-03-31'
 */
toast.draw.datepicker.getMonthRangeValue = (startTarget, endTarget) => {
  return {
    start: toast.draw.datepicker.getMonthValue(startTarget, "first"),
    end: toast.draw.datepicker.getMonthValue(endTarget, "last"),
  };
};

/**
 * DatePicker 값 가져오기
 * @param {string} target - input id
 * @returns {string} 날짜 문자열
 */
toast.draw.datepicker.getValue = (target) => {
  target = target.replace("#", "");
  const picker = toast.draw.datepicker.index[target];
  if (picker) {
    const date = picker.getDate();
    if (date) {
      return document.getElementById(target).value;
    }
  }
  return document.getElementById(target)?.value || "";
};

/**
 * DatePicker 값 설정
 * @param {string} target - input id
 * @param {Date|string} date - 설정할 날짜
 */
toast.draw.datepicker.setValue = (target, date) => {
  target = target.replace("#", "");
  const picker = toast.draw.datepicker.index[target];
  if (picker) {
    if (typeof date === "string") {
      date = new Date(date);
    }
    picker.setDate(date);
  }
};

/**
 * DatePicker 인스턴스 가져오기
 * @param {string} target - input id
 * @returns {DatePicker} DatePicker 인스턴스
 */
toast.draw.datepicker.getInstance = (target) => {
  target = target.replace("#", "");
  return toast.draw.datepicker.index[target];
};

/**
 * 클래스 기반 자동 초기화 (DOMContentLoaded 시 실행)
 * - .input--datepicker → yyyy-MM-dd
 * - .input--datepicker--year → yyyy
 * - .input--datepicker--month → yyyy-MM
 */
toast.draw.datepicker.autoInit = () => {
  // 일반 날짜 (yyyy-MM-dd)
  document
    .querySelectorAll(".input--datepicker, .input--datepicker")
    .forEach((el) => {
      if (!el.id) {
        el.id = "datepicker_" + Math.random().toString(36).substr(2, 9);
      }
      toast.draw.datepicker.create(el.id, { format: "yyyy-MM-dd" });
    });

  // 연도만 (yyyy)
  document
    .querySelectorAll(".input--datepicker--year, .input--datepicker--year")
    .forEach((el) => {
      if (!el.id) {
        el.id = "datepicker_" + Math.random().toString(36).substr(2, 9);
      }
      toast.draw.datepicker.create(el.id, { format: "yyyy", type: "year" });
    });

  // 연월 (yyyy-MM)
  document
    .querySelectorAll(".input--datepicker--month, .input--datepicker--month")
    .forEach((el) => {
      if (!el.id) {
        el.id = "datepicker_" + Math.random().toString(36).substr(2, 9);
      }
      toast.draw.datepicker.create(el.id, { format: "yyyy-MM", type: "month" });
    });
};

// DOM 로드 완료 시 자동 초기화
document.addEventListener("DOMContentLoaded", () => {
  toast.draw.datepicker.autoInit();
});
