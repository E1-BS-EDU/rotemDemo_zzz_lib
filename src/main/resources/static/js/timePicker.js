class timePicker{
	constructor(input, dropdown, options = {}) {
		this.input = input;
		this.input.autocomplete = 'off';
		
		this.dropdown = dropdown;

		this.interval = options.interval || 30;
		this.minTime = options.minTime || null;
		this.selectedTime = options.selectedTime || null;
		this.listEl = options.listEl || null;
		
		this.times = [];
		
		this.hh = '';
		this.mm = '';
		this.regex = /^[0-9:]*$/;
		this.hhmmRegex = /^\d{2}:\d{2}$/;
		
		this.generateTimes();
		this.render();
		this.bind();
		
		if(this.selectedTime)this.select(this.selectedTime);
	}

	generateTimes(){
		for(let h = 0; h <= 24; h++){
			for(let m = 0; m < 60; m+= this.interval){

				const hh = String(h).padStart(2,"0");
				const mm = String(m).padStart(2,"0");
				const t = `${hh}:${mm}`;

				if(!this.minTime || t >= this.minTime) this.times.push(t);
			}
		}
		
		//24:30 제거
		this.times.pop(this.times.length-1);
	}

	render(){
		this.dropdown.innerHTML=this.times
			.map(t=>`<div class="timepicker__item" data-time="${t}">${t}</div>`)
			.join("");
	}

	open(){
		this.dropdown.style.display="block";
		this.highlight();
	}

	close(){
		this.dropdown.style.display="none";
	}

	highlight(){
		const items=this.dropdown.querySelectorAll(".timepicker__item");

		items.forEach(i=>i.classList.remove("is-active"));

		const idx=this.times.indexOf(this.input.value);

		if(idx>-1){
			const el=items[idx];

			el.classList.add("is-active");
			this.dropdown.scrollTop = el.offsetTop - 80;
		}
	}

	select(time){
		this.input.value = time;
		this.input.dataset.prev = time;
		this.close();
	}

	change(step){
    	let idx = this.times.indexOf(this.input.value);

    	if(idx == -1) idx = 0;

    	idx+= step;

		if(idx<0) idx=this.times.length-1;
		if(idx>=this.times.length) idx = 0;

		this.input.value=this.times[idx];

		this.highlight();
	}

	autoFormat(v){
		if(v.length===3) return "0"+v[0]+":"+v.slice(1);
		
		if(v.length===4) return v.slice(0,2)+":"+v.slice(2);
		
		return v;
	}

	bind(){
		this.input.addEventListener("click", (e) => {
			e.stopPropagation();
			this.open();
		});

	    this.dropdown.addEventListener("click", (e) => {
			const item = e.target.closest(".timepicker__item");
	
			if(!item) return;
			this.select(item.dataset.time);
		});
	
	    document.addEventListener("click", () => {
			this.close();
	    });
	
		this.input.addEventListener("keydown", (e) => {
			if (e.key === "ArrowUp") {
				e.preventDefault();
				this.change(-1);
			}
	
			if (e.key === "ArrowDown") {
				e.preventDefault();
				this.change(1);
			}
		});
	
	    /*
	    this.input.addEventListener("wheel", (e) => {
			e.preventDefault();
	      
			if(e.deltaY < 0){
				this.change(-1);
			} else {
				this.change(1);
			}
	    });
	    */
	
		this.input.addEventListener("input", (e) => {
		    if (!this.regex.test(e.target.value)) {
		      // 허용하지 않는 문자 포함 시 이전 값으로 복원
		      e.target.value = e.target.dataset.prev || '';
		    } else {
		      // 허용하는 값이면 현재 값을 저장
		      e.target.dataset.prev = e.target.value;
		    }
		});
		
		this.input.addEventListener("blur", (e) => {
			// 허용 문자 체크
			if (!this.regex.test(e.target.value)) {
				e.target.value = e.target.dataset.prev;
				return;
			}
			
		    // 2) 이미 HH:MM 형태면 그대로 통과
		    if (this.hhmmRegex.test(e.target.value)) {
				e.target.value = e.target.value.slice(0, 5); 
				return;
			}
			
			// 3) 숫자만 추출
    		const digits = e.target.value.replace(/[^0-9]/g, '');

    		// 4) 앞 4자리만 사용
    		const firstFour = digits.slice(0, 4);
    		
			if (firstFour.length < 2) {
				// 2자리 미만이면 그대로
				e.target.value = firstFour;
				return;
			}
    		
			let hh = firstFour.slice(0, 2);
			let mm = firstFour.slice(2, 4);

			// MM 한 자리면 뒤에 0, 없으면 00
			if (mm.length === 1) mm += '0';
			if (mm.length === 0) mm = '00';

			// HH, MM 숫자 변환
			let hhNum = parseInt(hh, 10);
			let mmNum = parseInt(mm, 10);

			// HH 범위 보정
			if (hhNum > 23) hhNum = 23;

			// MM을 00 또는 30으로 보정
			if (mmNum < 15) mmNum = 0;
			else mmNum = 30;

			// 문자열로 다시 변환, 두 자리로 맞춤
			hh = hhNum.toString().padStart(2, '0');
			mm = mmNum.toString().padStart(2, '0');

			e.target.value = `${hh}:${mm}`;
			e.target.dataset.prev = e.target.value;
		});
	}
}