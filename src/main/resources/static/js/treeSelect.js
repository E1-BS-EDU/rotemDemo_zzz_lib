class treeSelect {
	constructor(el, data, options = {}) {
		this.el = el;
		this.data = data.contents || [];

		// 필드명 기본값 및 사용자 지정 옵션 병합
		this.nameField = options.nameField || 'name';
		this.valueField = options.valueField || 'value';
		this.childrenField = options.childrenField || '_children';
		this.selectedId = options.selectedId || 'inputId';
		this.selectedData = options.selectedData || '';
		this.checkable = options.checkable || false; // 체크박스 옵션
		this.summaryThreshold = Number(options.summaryThreshold || 3);
		
		this.selectedValues = []; // 체크박스 선택값 저장
		this.el.__treeSelectInstance = this;
		
		this.render();
		this.build(this.data, this.list);
		this.bind();
		
		if(this.selectedData) this.el.querySelector(".ts__box").textContent = this.selectedData;
	};

	render() {
		this.el.classList.add("tree-select");
		this.el.innerHTML = `<div class="ts__box" tabindex="0"></div>
								<ul class="ts__list"></ul>`;
		this.box = this.el.querySelector(".ts__box");
		this.list = this.el.querySelector(".ts__list");
	}

	build(nodes, parent) {
		nodes.forEach(node => {
			const li = document.createElement("li");
			li.className = "ts__node";
			li.setAttribute('data-value', node[this.valueField]);
			li.setAttribute('data-name', node[this.nameField]);

			const padding = node.level ? node.level * 15 - 10 : 0;
			let itemHTML = '';

			if(this.checkable) {
				itemHTML = `<label class="label-ui" style="padding-left: ${padding}px">
								<input type="checkbox" data-value="${node[this.valueField]}"/> 
								<span>${node[this.nameField]}</span>
							</label>`;
			} else {
				itemHTML = `<div class="ts__item ts__item--level${node.level}" data-value="${node[this.valueField]}" style="padding-left: ${padding}px">
								${node[this.nameField]}
							</div>`;
			}
			
			li.innerHTML = itemHTML;

			if (node[this.childrenField] && node[this.childrenField].length) {
				const ul = document.createElement("ul");
				ul.className = "ts__children";
				ul.style.display = "block";

				this.build(node[this.childrenField], ul);
				li.appendChild(ul);
			}

			if (this.checkable) {
				const checkbox = li.querySelector('input[type="checkbox"]');
				checkbox.addEventListener('change', (e) => this.handleCheck(e, node, li));
			} else {
				li.querySelector(".ts__item").onclick = (e) => {
					this.select(node);
					e.stopPropagation();
				}
			}

			parent.appendChild(li);
		});
	}

	handleCheck(e, node, li) {
		const checked = e.target.checked;

		// 현재 노드 + 하위 노드 모두 같은 상태로 설정
		this.setDescendantsChecked(li, checked);

		// 상위 노드의 checked/indeterminate 상태 갱신
		this.updateAncestors(li);

		// 출력값 갱신 (체크된 상위가 있으면 하위는 출력 제외)
		this.refreshCheckedOutput();
	}

	setDescendantsChecked(li, checked) {
		const checkboxes = li.querySelectorAll('input[type="checkbox"]');
		checkboxes.forEach(cb => {
			cb.checked = checked;
			cb.indeterminate = false;
		});
	}

	updateAncestors(li) {
		let parentLi = li.parentElement?.closest('.ts__node');
		while (parentLi) {
			this.updateSingleAncestor(parentLi);
			parentLi = parentLi.parentElement?.closest('.ts__node');
		}
	}

	updateSingleAncestor(parentLi) {
		const directChildren = Array.from(parentLi.children)
			.filter(child => child.classList && child.classList.contains('ts__children'))
			.flatMap(ul => Array.from(ul.children))
			.filter(childLi => childLi.classList && childLi.classList.contains('ts__node'));

		const parentCheckbox = parentLi.querySelector(':scope > label input[type="checkbox"]');
		if (!parentCheckbox || directChildren.length === 0) return;

		const childCheckboxes = directChildren
			.map(childLi => childLi.querySelector(':scope > label input[type="checkbox"]'))
			.filter(Boolean);

		const allChecked = childCheckboxes.length > 0 && childCheckboxes.every(cb => cb.checked);
		const someChecked = childCheckboxes.some(cb => cb.checked || cb.indeterminate);

		parentCheckbox.checked = allChecked;
		parentCheckbox.indeterminate = !allChecked && someChecked;
	}

	refreshCheckedOutput(dispatch = true) {
		const allChecked = Array.from(this.list.querySelectorAll('input[type="checkbox"]:checked'));

		const effectiveChecked = allChecked.filter(cb => {
			const parentChecked = cb.closest('.ts__node')
				?.parentElement
				?.closest('.ts__node')
				?.querySelector(':scope > label input[type="checkbox"]:checked');
			return !parentChecked;
		});

		const values = effectiveChecked.map(cb => cb.getAttribute('data-value')).filter(Boolean);
		const names = effectiveChecked
			.map(cb => cb.closest('label')?.querySelector('span')?.textContent?.trim())
			.filter(Boolean);

		this.selectedValues = values;
		this.box.textContent = this.getSummaryText(names);
		this.box.title = names.join(', ');

		const target = document.getElementById(this.selectedId);
		if (target) {
			target.value = values.join(',');
			if (dispatch) {
				target.dispatchEvent(new Event("change"));
			}
		}
	}

	getSummaryText(names) {
		if (!Array.isArray(names) || names.length === 0) return '';
		if (names.length >= this.summaryThreshold) {
			return `${names[0]} 외 ${names.length - 1}개`;
		}
		return names.join(', ');
	}

	setCheckedValues(rawValues, dispatch = true) {
		if (!this.checkable) return;

		const values = Array.isArray(rawValues)
			? rawValues.map(v => String(v).trim()).filter(Boolean)
			: String(rawValues || '').split(',').map(v => v.trim()).filter(Boolean);

		const allCheckboxes = Array.from(this.list.querySelectorAll('input[type="checkbox"]'));
		allCheckboxes.forEach(cb => {
			cb.checked = false;
			cb.indeterminate = false;
		});

		values.forEach(value => {
			const checkbox = allCheckboxes.find(cb => cb.getAttribute('data-value') === value);
			if (!checkbox) return;
			checkbox.checked = true;
			const li = checkbox.closest('.ts__node');
			if (li) this.setDescendantsChecked(li, true);
		});

		const allNodes = Array.from(this.list.querySelectorAll('.ts__node'));
		for (let i = allNodes.length - 1; i >= 0; i--) {
			this.updateSingleAncestor(allNodes[i]);
		}

		this.refreshCheckedOutput(dispatch);
	}

	select(node) {
		this.box.textContent = node[this.nameField];
		this.list.style.display = "none";
		this.list.classList.remove("is-open");
		document.getElementById(this.selectedId).value = node[this.valueField];
		document.getElementById(this.selectedId).dispatchEvent(new Event("change"));
	}

	bind() {
		this.box.onclick = (e) => {
			const rect = this.box.getBoundingClientRect();
			const dropdownHeight = this.list.offsetHeight;
			const windowHeight = window.innerHeight;

			if (windowHeight - rect.bottom < dropdownHeight) {
				this.list.style.position = 'absolute';
				this.list.style.top = `-${dropdownHeight}px`;
			} else {
				this.list.style.position = 'absolute';
				this.list.style.top = '100%';
			}

			this.list.style.display = this.list.style.display === "block" ? "none" : "block";
			this.list.style.display === "block" ? this.list.classList.add("is-open") : this.list.classList.remove("is-open");
			
			e.stopPropagation();
		};

		document.addEventListener("click", (e) => {
			if (!this.el.contains(e.target)) {
				this.list.style.display = "none";
				this.list.classList.remove("is-open");
			}
		});

		this.box.addEventListener("keydown", (e) => {
			if (e.key === "ArrowDown") {
				this.list.style.display = "block";
			}
		});
	}
}