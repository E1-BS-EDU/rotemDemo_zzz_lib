var E1 = {
    
    I18n: {
        messageMap: {}, 
        currentLang: localStorage.getItem('siteLang') || 'KO',  //저장된 언어 설정이 있으면 그걸 쓰고, 없으면 무조건 한국어('KO')로 해라
        
        pendingRequesters: [],

        /**
         * [초기화]
         */
        init: async function(callback) {
            // 1. 메시지 수신 대기 (가장 먼저!)
            this.listen();

            // 2. Iframe 또는 팝업(9003)인 경우
            if (window.self !== window.top || window.opener) {
                console.log("[E1-Lib] 자식 창(9003) -> 부모(9001)에게 데이터 요청");
                
                // 부모(opener 또는 parent)에게 요청 발송
                const target = window.opener || window.parent;
                if(target) {
                    target.postMessage({ type: 'E1_REQ_INIT_DATA' }, '*');
                }
            } 
            // 3. Main(9001)인 경우
            else {
                console.log("[E1-Lib] 메인 창(9001) -> 데이터 로드 시작");
                await this.loadData(); 
                this.apply(this.currentLang);
            }

            // 콜백 실행 (Grid 생성 등은 데이터 로드 후에 하도록 유도)
            if (typeof callback === 'function') callback();
        },

        /**
         * [데이터 로드] Main 전용
         */
        loadData: async function() {
            // 1. 캐시 확인
            const cached = sessionStorage.getItem('GLOBAL_MESSAGES');
            if (cached) {
                this.messageMap = JSON.parse(cached);
                // 캐시가 있어도 혹시 기다리는 자식이 있을 수 있으니 전송
                this.processPendingRequesters();
                this.broadcastToIframes(); 
                return;
            }

            const token = localStorage.getItem('Authorization') || sessionStorage.getItem('Authorization') || '';
			
			console.log("[E1-Lib] 데이터 로드 시작 . 1 ");
            
			try {
                // 2. API 호출
                const apiUrl = (window.apiUrl || function (path) { return path; });
                const response = await fetch(apiUrl('/api/unit/if-zzz-obln-001'), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token 
                    },
                    body: JSON.stringify({}) 
                });

                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

				console.log("[E1-Lib] 데이터 로드 시작 . 2 ");

				                const resJson = await response.json();
                const list = Array.isArray(resJson.data) ? resJson.data : [];
                const map = {};

                list.forEach(item => {
                    const key = item.mlgObjId;
                    if (!map[key]) map[key] = {};
                    map[key][item.langCd] = item.mlgObjNm;
                });
                
				console.log("[E1-Lib] 데이터 로드 시작 . 3 ");

				                // 3. 데이터 저장
                this.messageMap = map;
                sessionStorage.setItem('GLOBAL_MESSAGES', JSON.stringify(map));

				console.log("[E1-Lib] 데이터 로드 시작 . 4 ");
				
                console.log("[E1-Lib] 데이터 로드 완료. 대기중인 자식들에게 전송 시작.");

                // [핵심 해결책] 로드가 끝났으니, 기다리던 친구들(Pending)과 iframe들에게 싹 돌림
                this.processPendingRequesters();
				console.log("[E1-Lib] 데이터 로드 시작 . 5 ");

				this.broadcastToIframes();
				console.log("[E1-Lib] 데이터 로드 시작 . 6 ");


            } catch (e) {
                console.error("[E1-Lib] 데이터 로드 실패:", e);
            }
        },

        get: function(code) {
            if (!this.messageMap || !this.messageMap[code]) return code; // 없으면 코드 반환
            return this.messageMap[code][this.currentLang] || this.messageMap[code]['KO'] || code;
        },

		apply: function(lang) {
		    this.currentLang = lang;
		    const self = this;
		    
		    $('[data-lang]').each(function() {
		        const $el = $(this);
		        const code = $el.data('lang');
		        const text = self.get(code);

		        // 번역된 텍스트가 없거나, 코드가 그대로 리턴된 경우 건너뜀
		        if (!text || text === code) return;

		        // [핵심] 자식 요소 중 아이콘(i 태그, svg 등)이 있는지 확인
		        if ($el.children().length > 0) {
		            // 자식 요소가 있다면, 텍스트 노드만 찾아서 변경해야 함
		            // 1. 모든 자식 노드 순회
		            let textNodeFound = false;
		            
		            $el.contents().each(function() {
		                // Node.TEXT_NODE === 3
		                if (this.nodeType === 3 && this.nodeValue.trim() !== '') {
		                    this.nodeValue = text; // 텍스트만 교체
		                    textNodeFound = true;
		                    return false; // 첫 번째 텍스트만 바꾸고 종료 (원한다면)
		                }
		            });

		            // 만약 텍스트 노드가 아예 없었다면 (예: <button><i/></button> -> 텍스트 추가 필요)
		            if (!textNodeFound) {
		                $el.append(" " + text); 
		            }
		        } 
		        // 자식 요소가 없으면 그냥 텍스트 교체 (기존 방식)
		        else {
		            $el.text(text);
		        }
		    });
		},

        // ========================================================
        // [통신] 메시지 수신
        // ========================================================
        listen: function() {
            const self = this;
            window.addEventListener('message', function(e) {
                const data = e.data;

                // [Main 역할] 자식이 데이터를 요청함
                if (data.type === 'E1_REQ_INIT_DATA') {
                    const msgs = sessionStorage.getItem('GLOBAL_MESSAGES');
                    
                    if (msgs) {
                        // 1. 데이터가 있으면 즉시 전송
                        console.log("[E1-Lib] 자식 요청 -> 즉시 전송");
                        self.sendDataToChild(e.source);
                    } else {
                        // 2. [중요] 데이터가 아직 없으면(로딩중), 대기열에 명단 작성!
                        console.log("[E1-Lib] 자식 요청 -> 로딩중이라 대기열(Pending)에 추가");
                        self.pendingRequesters.push(e.source);
                    }
                }

                // [Child 역할] 부모가 데이터를 줌
                if (data.type === 'E1_RES_INIT_DATA') {
                    console.log("[E1-Lib] 부모로부터 데이터 수신!");
                    
                    if(data.token) localStorage.setItem('Authorization', data.token);
                    if(data.lang) localStorage.setItem('siteLang', data.lang);
                    // if(data.userNm) localStorage.setItem('userNm', data.userNm);
                    // if(data.deptCd) localStorage.setItem('deptCd', data.deptCd);
                    
                    if(data.msgs) {
                        sessionStorage.setItem('GLOBAL_MESSAGES', data.msgs);
                        self.messageMap = JSON.parse(data.msgs);
                        // 화면 적용
                        self.apply(data.lang || 'KO');
                        
                        // (옵션) 그리드 등 초기화가 늦게 필요한 경우 이벤트 발생
                        if (window.jQuery) $(window).trigger('E1_I18N_READY');
                    }
                }
                
                if (data.type === 'E1_LANG_CHANGE') {
                    self.apply(data.lang);
                }
            });
        },

        sendDataToChild: function(targetWindow) {
            if (!targetWindow) return;
            // postMessage 시 객체 복사 에러 방지를 위해 문자열/기본타입 위주 전송 권장
            targetWindow.postMessage({
                type: 'E1_RES_INIT_DATA',
                token: localStorage.getItem('Authorization'),
                msgs: sessionStorage.getItem('GLOBAL_MESSAGES'),
                lang: localStorage.getItem('siteLang'),
                userNm: localStorage.getItem('userNm'),
                deptCd: localStorage.getItem('deptCd')
            }, '*');
        },

        /**
         * 대기열에 있던 자식들에게 일괄 전송 후 명단 삭제
         */
        processPendingRequesters: function() {
			console.log(" >>>  processPendingRequesters  :: ", this.pendingRequesters.length);
            if (this.pendingRequesters.length > 0) {
                console.log(`[E1-Lib] 대기중인 ${this.pendingRequesters.length}개의 창에 데이터 전송`);
                this.pendingRequesters.forEach(source => {
                    this.sendDataToChild(source);
                });
                this.pendingRequesters = []; // 명단 초기화
            }
        },

        broadcastToIframes: function() {
            const iframes = document.querySelectorAll('iframe');
            iframes.forEach(iframe => {
                if (iframe.contentWindow) {
                    this.sendDataToChild(iframe.contentWindow);
                }
            });
        }
    }
};
