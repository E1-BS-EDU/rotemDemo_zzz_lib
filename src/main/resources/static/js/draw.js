window.toast = window.toast || {};
toast.draw = toast.draw || {};

toast.draw.table = (target, columns, server, tableConfig) => {
  target = target.replace("#", "");
  let gridConfig = {
    el: document.getElementById(target),
    scrollX: true,
    scrollY: true,
    contextMenu: null,
    rowHeight: 35,
    minRowHeight: 35,
    bodyHeight: "fitToParent",
    header: {
      height: 35,
    },
    columns: columns,
    pageOptions: {
      perPage: 20,
    },
    columnsOptions: {
      resizable: true,
    },
    summary: {
      position: "bottom",
      height: 30,
      columnContent: {},
      defaultContent: {
        template() {
          return "";
        },
      },
    },
  };

  if (server) {
    server.param.isToastGrid = true;
    server.param.lang = "ko";

    gridConfig.data = {
      api: {
        readData: {
          url: server.url,
          method: "POST",
          initParams: server.param,
        },
      },
      contentType: "application/json",
    };

    if (server.initialRequest != undefined && server.initialRequest != null) {
      gridConfig.data.initialRequest = server.initialRequest;
    }
  }

  if (tableConfig) {
    if (tableConfig.rowHeaders) {
      gridConfig.rowHeaders = tableConfig.rowHeaders;
    }
    if (tableConfig.rowCheck) {
      if (gridConfig.rowHeaders) {
        gridConfig.rowHeaders.push("checkbox");
      } else {
        let checkboxStyle = "";
        if (tableConfig?.headerCheck === false) {
          checkboxStyle = "display:none";
        }

        gridConfig.rowHeaders = [
          {
            type: "checkbox",
            header:
              `
             <label class="label-ui label-ui-only" for="` +
              target +
              `_all-checkbox" class="tg-checkbox" style="` +
              checkboxStyle +
              `">
                                <input type="checkbox" id="` +
              target +
              `_all-checkbox" class="hidden-input" name="_checked" />
                                <span></span>
                            </label>
                            `,
            renderer: {
              type: CheckboxCommonRenderer,
              option: { name: "chk" },
            },
          },
        ];
      }
    }

    if (tableConfig.rowNum) {
      const rowNumHeader = {
        type: "rowNum",
        renderer: { type: ContinuousRowNumRenderer },
      };
      if (gridConfig.rowHeaders) gridConfig.rowHeaders.push(rowNumHeader);
      else gridConfig.rowHeaders = [rowNumHeader];
    }

    if (tableConfig.perPage)
      gridConfig.pageOptions.perPage = tableConfig.perPage;

    if (tableConfig.useClient)
      gridConfig.pageOptions.useClient = tableConfig.useClient;

    if (!tableConfig.pagging) gridConfig.pageOptions = {};

    if (tableConfig.height) gridConfig.bodyHeight = tableConfig.height;

    if (tableConfig.rowHeight) gridConfig.rowHeight = tableConfig.rowHeight;

    if (tableConfig.minRowHeight)
      gridConfig.minRowHeight = tableConfig.minRowHeight;

    if (tableConfig.header) gridConfig.header = tableConfig.header;

    if (tableConfig.headerHeight) {
      if (gridConfig.header)
        gridConfig.header.height = tableConfig.headerHeight;
      else gridConfig.header = { height: tableConfig.headerHeight };
    }

    if (tableConfig.scrollX == undefined) gridConfig.scrollX = true;
    else gridConfig.scrollX = tableConfig.scrollX;

    if (tableConfig.scrollY == undefined) gridConfig.scrollY = true;
    else gridConfig.scrollY = tableConfig.scrollY;

    if (tableConfig.treeColumnOptions)
      gridConfig.treeColumnOptions = tableConfig.treeColumnOptions;

    if (tableConfig.columnOptions)
      gridConfig.columnOptions = tableConfig.columnOptions;

    if (tableConfig.contextMenu)
      gridConfig.contextMenu = tableConfig.contextMenu;

    if (tableConfig.virtualScrolling)
      gridConfig.virtualScrolling = tableConfig.virtualScrolling;

    if (tableConfig.editingEvent)
      gridConfig.editingEvent = tableConfig.editingEvent;

    if (tableConfig.toolTip) gridConfig.header.columns = tableConfig.toolTip;

    if (tableConfig.essential)
      gridConfig.header.columns = tableConfig.essential;

    if (tableConfig.summary) {
      gridConfig.summary.height = 30;
    } else {
      gridConfig.summary.height = 0;
    }
  }

  const toastGrid = new tui.Grid(gridConfig);

  const applyTreeInitialDisplay = () => {
    if (!tableConfig?.treeColumnOptions) return;

    const shouldExpandAll = tableConfig?.treeExpandAllOnLoad === true;
    const shouldCollapseLastDepth =
      tableConfig?.treeAutoCollapseLastDepth === true;

    if (!shouldExpandAll && !shouldCollapseLastDepth) {
      return;
    }

    if (shouldExpandAll && typeof toastGrid.expandAll === "function") {
      toastGrid.expandAll();
    }

    if (!shouldCollapseLastDepth || typeof toastGrid.collapse !== "function") {
      return;
    }

    const rows = toastGrid.getData?.() || [];
    if (rows.length === 0) return;

    const levelField = String(tableConfig?.treeLevelField || "").trim();

    if (levelField) {
      const levelNumbers = rows
        .map((row) => Number(row?.[levelField]))
        .filter((v) => Number.isFinite(v));

      if (levelNumbers.length > 0) {
        const maxLevel = Math.max(...levelNumbers);
        const collapseLevel = maxLevel - 1;
        rows.forEach((row) => {
          const rowLevel = Number(row?.[levelField]);
          if (Number.isFinite(rowLevel) && rowLevel === collapseLevel) {
            toastGrid.collapse(row.rowKey);
          }
        });
        return;
      }
    }

    // fallback: tree meta 기반으로 마지막 depth 직전 노드 접기
    rows.forEach((row) => {
      const fullRow = toastGrid.getRow(row.rowKey);
      const tree = fullRow?._attributes?.tree || {};
      const childKeys = Array.isArray(tree.childRowKeys)
        ? tree.childRowKeys
        : [];
      if (childKeys.length === 0) return;

      const hasGrandChildren = childKeys.some((childRowKey) => {
        const childRow = toastGrid.getRow(childRowKey);
        const childTree = childRow?._attributes?.tree || {};
        return (
          Array.isArray(childTree.childRowKeys) &&
          childTree.childRowKeys.length > 0
        );
      });

      if (!hasGrandChildren) {
        toastGrid.collapse(row.rowKey);
      }
    });
  };

  toastGrid.on("response", () => {
    setTimeout(applyTreeInitialDisplay, 0);
  });

  toastGrid.on("onGridUpdated", () => {
    setTimeout(applyTreeInitialDisplay, 0);
  });

  const bindDblClickAuthGuard = () => {
    const authType = tableConfig?.dblClickAuth;
    if (!authType) return;
    const authTypes = Array.isArray(authType) ? authType : [authType];
    const filteredAuthTypes = authTypes.filter(Boolean);
    if (!filteredAuthTypes.length) return;

    const denyMessage =
      tableConfig?.dblClickDenyMessage || "해당 작업 권한이 없습니다.";
    const originalOn = toastGrid.on.bind(toastGrid);

    toastGrid.on = (eventName, handler) => {
      if (eventName !== "dblclick") {
        return originalOn(eventName, handler);
      }

      return originalOn(eventName, (ev) => {
        const allowed = filteredAuthTypes.some((type) =>
          window.hasAuthType(type),
        );
        if (!allowed) {
          ev.stop();
          fnAlert(denyMessage);
          return;
        }

        handler(ev);
      });
    };
  };

  bindDblClickAuthGuard();

  const parseGridResponse = (ev) => {
    let result = null;
    try {
      if (ev?.xhr?.response == null) {
        result = null;
      } else if (typeof ev.xhr.response === "string") {
        result = JSON.parse(ev.xhr.response);
      } else {
        result = ev.xhr.response;
      }
    } catch (e) {
      result = null;
    }
    return result;
  };

  const resolveTotalCountTarget = () => {
    if (tableConfig?.totalCount === false) return null;

    const gridEl = toastGrid?.el || null;
    const container = gridEl ? gridEl.closest(".tbl-wrap") : null;
    const customTarget = tableConfig?.totalCountTarget;

    if (typeof customTarget === "function") {
      return (
        customTarget({
          grid: toastGrid,
          gridEl,
          container,
          targetId: target,
        }) || null
      );
    }

    if (customTarget?.nodeType === 1) {
      return customTarget;
    }

    if (typeof customTarget === "string") {
      return (
        container?.querySelector(customTarget) ||
        document.querySelector(customTarget)
      );
    }

    return (
      container?.querySelector("[data-total-count]") ||
      container?.querySelector("#totalCount") ||
      document.querySelector(`[data-total-count-for="${target}"]`) ||
      document.getElementById(`${target}TotalCount`) ||
      document.querySelector("#totalCount")
    );
  };

  if (tableConfig?.rowNum) {
    toastGrid.__perPage = gridConfig.pageOptions?.perPage || 20;
    toastGrid.__pageOffset = 0;

    toastGrid.on("response", (ev) => {
      const result = parseGridResponse(ev);
      const page = result?.data?.pagination?.page;
      const safePage = Number(page) > 0 ? Number(page) : 1;
      toastGrid.__pageOffset = (safePage - 1) * toastGrid.__perPage;
    });
  }

  toastGrid.on("response", (ev) => {
    const result = parseGridResponse(ev);
    const totalCount = result?.data?.pagination?.totalCount;
    if (totalCount == null) return;

    const totalCountTarget = resolveTotalCountTarget();
    if (totalCountTarget && totalCountTarget.textContent !== undefined) {
      totalCountTarget.textContent = totalCount;
    }
  });

  tui.Grid.applyTheme("clean", {
    // outline: {
    //   //border: '#D4D4D4',
    //   showVerticalBorder: true,
    // },
    cell: {
      header: {
        showVerticalBorder: true,
        showHorizontalBorder: true,
      },
      rowHeader: {
        showVerticalBorder: true,
        showHorizontalBorder: true,
      },
      normal: {
        showVerticalBorder: true,
        showHorizontalBorder: true,
      },
    },
    row: {
      hover: {
        background: "var(--color-bg-grid-hover)",
      },
    },
    selection: {
      // background: "transparent",
      // border: "transparent"
    },
  });

  tui.Grid.setLanguage("en", {
    display: {
      noData: "No data",
    },
  });

  toastGrid.on("failResponse", () => {
    alert("시스템 오류가 발생하였습니다. 잠시 후 이용하세요.");
  });

  toastGrid.on("errorResponse", () => {
    alert("시스템 오류가 발생하였습니다. 잠시 후 이용하세요.");
  });

  toastGrid.on("click", (ev) => {
    let tableId = ev.instance.el.id;

    if (
      ev.targetType == "columnHeader" ||
      ev.targetType == "etc" ||
      ev.targetType == "dummy"
    ) {
      $(
        "#" +
          tableId +
          " " +
          ".tui-grid-body-container .tui-grid-layer-selection"
      ).css({ display: "none" });
    } else if (
      !toastGrid.getColumn(ev.columnName).editor ||
      (toastGrid.getColumn(ev.columnName).editor &&
        toastGrid.getColumn(ev.columnName).disabled)
    ) {
      let rowIndex = toastGrid.getIndexOfRow(ev.rowKey);

      toastGrid.setSelectionRange({
        start: [rowIndex, 0],

        end: [rowIndex, toastGrid.getColumns().length - 1],
      });
    }
  });

  toastGrid.on("onGridMounted", (ev) => {
    let tableId = ev.instance.el.id;

    $("#" + tableId + " " + ".tui-grid-container").click((ev) => {
      let className = $(ev)[0].target.className;

      let obj = $(ev)[0].target.children[0];

      if (!className.includes("tui-grid-cell-header") || !obj) return;

      if (obj.className.includes("tui-grid-btn-sorting")) {
        obj.click();
      }
    });
  });

  $("#" + target).contextmenu(function (e) {
    e.preventDefault();

    return false;
  });

  toast.draw.table.index[target] = toastGrid;

  return toast.draw.table.index[target];
};

toast.draw.table.index = {};
toast.draw.table.editors = toast.draw.table.editors || {};

toast.draw.table.isChecked = (target, limit) => {
  const grid = toast.draw.table.index[target];
  if (!grid) return false;
  let rowData = grid.getCheckedRows();
  if (rowData.length == 0) {
    alert("선택한 데이터가 없습니다.");
    return false;
  }

  if (limit && rowData.length > limit) {
    alert("데이터를 다시 선택하세요");
    return false;
  }

  return rowData;
};

toast.draw.table.reload = (target, params) => {
  let toastGrid = toast.draw.table.index[target];
  params.isToastGrid = true;
  params.lang = "ko";

  toastGrid.readData(1, params, true);
};

toast.draw.table.refreshLayout = (targetJqueryDomId) => {
  $.each(Object.keys(toast.draw.table.index), (idx, gridDomId) => {
    if (
      !targetJqueryDomId ||
      $(targetJqueryDomId).find("#" + gridDomId).length > 0
    ) {
      const currGrid = toast.draw.table.index[gridDomId];
      if (currGrid) currGrid.refreshLayout();
    }
  });
};

class DatepickerEditor {
  constructor(props) {
    this.input = document.createElement("input");
    this.input.type = "text";
    this.input.value = props?.value == null ? "" : String(props.value);
    this.initialValue = String(this.input.value || "").trim();
    this.lastValidValue =
      this.initialValue &&
      /^\d{4}-\d{2}-\d{2}$/.test(this.initialValue) &&
      moment(this.initialValue, "YYYY-MM-DD", true).isValid()
        ? this.initialValue
        : "";
    this.isDirty = false;
    this.input.className = "text_box input--datepicker";
    this.input.autocomplete = "off";
    this.input.maxLength = 10;
    this.input.inputMode = "numeric";

    this.inputId =
      "grid_datepicker_" +
      Date.now() +
      "_" +
      Math.random().toString(36).slice(2, 9);
    this.input.id = this.inputId;

    this.el = document.createElement("div");
    this.el.style.width = "100%";
    this.el.appendChild(this.input);
  }

  getElement() {
    return this.el;
  }

  getValue() {
    const value = String(this.input.value || "").trim();
    if (!value) {
      return "";
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(value) && moment(value, "YYYY-MM-DD", true).isValid()) {
      this.lastValidValue = value;
      return value;
    }
    return this.lastValidValue || "";
  }

  mounted() {
    let picker = null;
    const initialValue = String(this.initialValue || "").trim();
    const sanitizeDateInput = () => {
      const digits = String(this.input.value || "")
        .replace(/\D/g, "")
        .slice(0, 8);
      let formatted = digits;
      if (digits.length > 4 && digits.length <= 6) {
        formatted = `${digits.slice(0, 4)}-${digits.slice(4)}`;
      } else if (digits.length > 6) {
        formatted = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
      }
      if (formatted !== this.input.value) {
        this.input.value = formatted;
      }
    };
    const normalizeAndValidate = () => {
      const value = String(this.input.value || "").trim();
      if (!value) {
        return;
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(value) && moment(value, "YYYY-MM-DD", true).isValid()) {
        this.lastValidValue = value;
        return;
      }
      this.input.value = this.lastValidValue || "";
    };
    const blurInput = () => {
      setTimeout(() => {
        if (document.activeElement === this.input) {
          this.input.blur();
        }
      }, 0);
    };

    this.input.addEventListener("input", () => {
      sanitizeDateInput();
      this.isDirty = true;
    });

    if (window.toast?.draw?.datepicker?.create) {
      picker = toast.draw.datepicker.create(this.inputId, { format: "yyyy-MM-dd", portal: true });
      if (initialValue) {
        toast.draw.datepicker.setValue(this.inputId, initialValue);
      }
      if (picker && typeof picker.on === "function") {
        picker.on("change", () => {
          normalizeAndValidate();
          blurInput();
        });
      }
    }

    this.input.addEventListener("change", () => {
      this.isDirty = true;
      normalizeAndValidate();
      blurInput();
    });
    this.input.addEventListener("blur", normalizeAndValidate);

    setTimeout(() => {
      this.input.focus();
      this.input.select();
      if (picker && typeof picker.open === "function") {
        picker.open();
        return;
      }
      this.input.click();
    }, 10);
  }

  beforeDestroy() {
    try {
      const picker = toast.draw?.datepicker?.getInstance?.(this.inputId);
      if (picker && typeof picker.destroy === "function") {
        picker.destroy();
      }
    } catch (e) {}

    const container = document.getElementById(this.inputId + "-container");
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    if (toast.draw?.datepicker?.index) {
      delete toast.draw.datepicker.index[this.inputId];
    }
  }
}

toast.draw.table.editors.DatepickerEditor = DatepickerEditor;

class TimeEditor {
  constructor(props) {
    this.input = document.createElement("input");
    this.input.type = "time";
    this.input.step = 60;
    this.input.value = props?.value == null ? "" : String(props.value);
    this.input.className = "text_box";
    this.input.autocomplete = "off";

    this.el = document.createElement("div");
    this.el.style.width = "100%";
    this.el.appendChild(this.input);
  }

  getElement() {
    return this.el;
  }

  getValue() {
    return String(this.input.value || "").trim();
  }

  mounted() {
    // Use browser-native time input behavior without forced focus/picker open.
  }
}

toast.draw.table.editors.TimeEditor = TimeEditor;

class ContinuousRowNumRenderer {
  constructor(props) {
    this.el = document.createElement("span");
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    const { grid, rowKey } = props;
    const rowIndex = grid.getIndexOfRow(rowKey);
    const pageOffset = grid.__pageOffset || 0;
    this.el.textContent = pageOffset + rowIndex + 1;
  }
}

class TextInputRenderer {
	constructor(props) {
		const { grid, rowKey, columnInfo } = props;

		let el = document.createElement('input');
		el.type = 'text';

		el.style.width = "calc(100% - 20px)";
		el.className = "text_box";
		el.spellcheck = false;

		el.addEventListener('change', (ev) => {
	      // grid.setValue(행Key, 컬럼명, 바뀐값)
	      grid.setValue(rowKey, columnInfo.name, ev.target.value);
	    });

		this.el = el;
		this.render(props);


	}
	getElement() {
		return this.el;
	}

	render(props) {
		this.el.value = props.value;
	}
}

class CheckboxCommonRenderer {
  constructor(props) {
    const { grid, rowKey } = props;
    const label = document.createElement("label");
    label.className = "label-ui label-ui-only";
    label.setAttribute("for", String(rowKey));
    const hiddenInput = document.createElement("input");
    hiddenInput.className = "hidden-input";
    hiddenInput.id = String(rowKey);
    const customInput = document.createElement("span");
    //customInput.className = "custom-input";

    label.appendChild(hiddenInput);
    label.appendChild(customInput);
    hiddenInput.type = "checkbox";

    label.addEventListener("click", (ev) => {
      ev.preventDefault();

      if (ev.shiftKey) {
        grid[!hiddenInput.checked ? "checkBetween" : "uncheckBetween"](rowKey);
        return;
      }
      grid[!hiddenInput.checked ? "check" : "uncheck"](rowKey);
    });
    this.el = label;
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    const hiddenInput = this.el.querySelector(".hidden-input");
    const checked = Boolean(props.value);
    hiddenInput.checked = checked;
  }
}

class SelectRenderer {
  constructor(props) {
    const { grid, rowKey, columnInfo } = props;
    const { list = [] } = columnInfo.renderer?.options || {};

    const el = document.createElement("select");
    el.className = "combo_box";

    // 기본 선택 옵션
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.text = "-선택-";
    el.add(placeholder);

    // options 생성
    if (!Array.isArray(list) || list.length === 0) {
      // no-op: placeholder만 유지
    } else {
      list.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.value;
        option.text = item.text;
        el.add(option);
      });
    }

    el.style.width = "calc(100% - 10px)";
    el.style.boxSizing = "border-box";
    el.style.border = "solid 1px #ddd";
    el.style.margin = "4px";
    el.style.textAlign = "center";
    el.style.paddingRight = "18px";

    el.addEventListener("mousedown", (ev) => {
      ev.stopPropagation();
    });

    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
    });

    el.addEventListener("change", (ev) => {
      let newVal = ev.target.value;
      grid.setValue(rowKey, columnInfo.name, newVal);
    });

    this.el = el;
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    const rawValue = props.value;
    const nextValue = rawValue == null ? "" : String(rawValue);

    // 옵션에 없는 값이면 기본 placeholder("")로 표시
    const hasOption = Array.from(this.el.options).some(
      (opt) => opt.value === nextValue
    );
    this.el.value = hasOption ? nextValue : "";
  }
}

class ReadonlyCheckboxRenderer {
  constructor(props) {
    const { columnInfo } = props;
    const { valueType = "number", truthyValue = "Y", falsyValue = "N" } =
      columnInfo.renderer?.options || {};

    const label = document.createElement("label");
    label.className = "label-ui label-ui-only readonly";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "hidden-input";

    const span = document.createElement("span");

    label.appendChild(input);
    label.appendChild(span);

    this.el = label;
    this.input = input;
    this.options = { valueType, truthyValue, falsyValue };
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    const rawValue = props.value;
    const { valueType, truthyValue } = this.options;

    let checked = false;
    if (valueType === "number") checked = Number(rawValue) === 1;
    else if (valueType === "boolean") checked = Boolean(rawValue);
    else checked = rawValue === truthyValue || rawValue === true || rawValue === 1 || rawValue === "1";

    this.input.checked = checked;
  }
}

class YNCheckboxRenderer {
  constructor(props) {
    const { grid, rowKey, columnInfo } = props;
    const { valueType = "number", truthyValue = "Y", falsyValue = "N" } =
      columnInfo.renderer?.options || {};

    const label = document.createElement("label");
    label.className = "label-ui label-ui-only";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "hidden-input";

    const span = document.createElement("span");

    label.appendChild(input);
    label.appendChild(span);

    input.addEventListener("change", (ev) => {
      const checked = ev.target.checked;
      let nextValue;

      if (valueType === "number") nextValue = checked ? 1 : 0;
      else if (valueType === "boolean") nextValue = checked;
      else nextValue = checked ? truthyValue : falsyValue;

      grid.setValue(rowKey, columnInfo.name, nextValue);
    });

    this.el = label;
    this.input = input;
    this.options = { valueType, truthyValue, falsyValue };
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    const rawValue = props.value;
    const { valueType, truthyValue } = this.options;

    let checked = false;
    if (valueType === "number") checked = Number(rawValue) === 1;
    else if (valueType === "boolean") checked = Boolean(rawValue);
    else checked = rawValue === truthyValue || rawValue === true || rawValue === 1 || rawValue === "1";

    this.input.checked = checked;
  }
}


class SelectTdRenderer {
  constructor(props) {
    this.el = document.createElement("span");
    this.el.className = "grid-link";
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    this.el.textContent = "v" + props.value;
  }
}

class SetTippyRenderer {
  constructor(props) {
    this.options = props?.columnInfo?.renderer?.options || {};
    this.el = document.createElement("span");
    this.tippyInstance = null;
    this.render(props);
  }

  getElement() {
    return this.el;
  }

  render(props) {
    const displayText = String(props?.formattedValue ?? props?.value ?? "");
    this.el.textContent = displayText;

    const tooltipField = this.options?.tooltipField;
    const tooltipFormatter = this.options?.tooltipFormatter;
    const toolTipType = this.options?.type;

    let tooltipText = displayText;
    if (typeof tooltipFormatter === "function") {
      tooltipText = String(tooltipFormatter(props) ?? "");
    } else if (tooltipField && props?.grid && props?.rowKey != null) {
      const rowData = typeof props.grid.getRow === "function"
        ? props.grid.getRow(props.rowKey)
        : null;
      if (toolTipType === "emplTree") {
        const workType = rowData?.workYn === "N" ? "퇴사일자: " : rowData?.currentDeptYn === "N" ? "부서이동일자: " : "";
        tooltipText = workType + String(rowData?.[tooltipField] ?? "");        
      } else {
        tooltipText = String(rowData?.[tooltipField] ?? "");
      }
    }

    this.el.title = tooltipText;

    requestAnimationFrame(() => {
      const cellEl = this.el.closest("td") || this.el.closest(".tui-grid-cell");
      const rowEl = this.el.closest("tr") || cellEl?.closest("tr");

      if (cellEl) {
        if (tooltipText) {
          cellEl.setAttribute("title", tooltipText);
        } else {
          cellEl.removeAttribute("title");
        }
      }

      if (rowEl) {
        if (tooltipText) {
          rowEl.setAttribute("title", tooltipText);
        } else {
          rowEl.removeAttribute("title");
        }
      }
    });
    
    // if (window.tippy) {
    //   if (this.tippyInstance && typeof this.tippyInstance.setContent === "function") {
    //     this.tippyInstance.setContent(tooltipText);
    //   } else {
    //     this.tippyInstance = tippy(this.el, {
    //       content: '<div style="width: 155px;">' + tooltipText + '</div>',
    //       allowHTML: true,
    //       placement: this.options?.placement || "top",
    //       theme: this.options?.theme || "light-border",
    //       delay: this.options?.delay || [500, 0],
    //     });
    //   }
    // } else {
    //   this.el.title = tooltipText;
    // }
  }

  beforeDestroy() {
    if (this.tippyInstance && typeof this.tippyInstance.destroy === "function") {
      this.tippyInstance.destroy();
    }
  }
}