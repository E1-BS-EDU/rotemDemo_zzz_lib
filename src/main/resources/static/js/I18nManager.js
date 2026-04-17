class I18nManager {
    constructor() {
        this.data = null; // 현재 페이지에서 사용할 데이터만 담김
        this.currentLang = 'KO';  // KO
        this.pageDomain = 'common';
    }
 
    init() {
		
		this.currentLang = localStorage.getItem('selectedLang') || 'KO';  // 대상언어
        const contentEl = document.getElementById('domainContent');
        this.pageDomain = contentEl?.dataset.domain || document.body.dataset.domain || 'common';

        // A. sessionStorage에서 전체 데이터 확인
        const cachedData = sessionStorage.getItem('i18nData');

        if (cachedData) {
            console.log("Storage에서 데이터 로드 (DB 호출 X)");
            
            // 1. 전체 데이터 파싱 (모든 도메인 포함)
            const fullData = JSON.parse(cachedData);

			// 1. 공통('common') 데이터 가져오기 (없으면 빈 객체)
			const commonData = fullData['common'] || {};

			// 2. 현재 페이지 도메인 데이터 가져오기 (없으면 빈 객체)
			const pageData = fullData[this.pageDomain] || {};

			// 3. 두 데이터 병합
			// commonData를 먼저 펼치고, pageData를 그 뒤에 펼쳐서 덮어씀
			// 결과: 공통 키와 페이지 전용 키를 모두 포함한 하나의 객체가 됨
			this.data = { ...commonData, ...pageData };			

			//console.log("cachedData true this.Data :: ", JSON.stringify(this.data));
            // 3. 화면 렌더링
            this.updateView();
        } else {
            console.log("DB 데이터 요청 (Ajax)");
            // B. 데이터가 없으면 DB 호출 (비동기)
            // 주의: 여기서 즉시 렌더링하면 안 됨 (데이터가 아직 오지 않음)
            this.fetchFromDB();
			const fullData = JSON.parse(cachedData);
			
			// 1. 공통('common') 데이터 가져오기 (없으면 빈 객체)
			const commonData = fullData['common'] || {};

			// 2. 현재 페이지 도메인 데이터 가져오기 (없으면 빈 객체)
			const pageData = fullData[this.pageDomain] || {};

			// 3. 두 데이터 병합
			// commonData를 먼저 펼치고, pageData를 그 뒤에 펼쳐서 덮어씀
			// 결과: 공통 키와 페이지 전용 키를 모두 포함한 하나의 객체가 됨
			this.data = { ...commonData, ...pageData };			

			//console.log("cachedData false this.Data :: ", JSON.stringify(this.data));
			this.updateView();
        }
    }

    fetchFromDB() {
        // fnI18nAjax는 비동기 함수이므로, 데이터 처리는 반드시 callback 내부에서 해야 함
        fnI18nAjax((result) => {
            if (!result) return;

            // 1. 현재 언어('KO')에 맞는 데이터 찾기
            const targetData = result.find(item => item.langCd === this.currentLang);
            if (targetData && targetData.jsonResult) {
                // 2. 문자열 JSON을 객체로 변환 (전체 도메인 데이터)
                const fullData = JSON.parse(targetData.jsonResult);
                // 3. 전체 데이터를 sessionStorage에 저장 (다른 페이지 이동 시 재사용 목적)
                sessionStorage.setItem('i18nData', JSON.stringify(fullData));
                //console.log("전체 데이터 Storage 저장 완료");
            }
        });
    }

    t(key) {
        if (!this.data) return key;
        return this.data[key] || key;
    }

    updateView() {
        const elements = document.querySelectorAll('[data-lang]');
        elements.forEach(el => {
            const key = el.dataset.lang;
            el.textContent = this.t(key);
        });
        document.documentElement.lang = this.currentLang;
    }
	
	changeLanguage(lang) {
	        if (this.currentLang === lang) return; // 같은 언어면 무시

	        // 1. 언어 설정 변경 및 저장
	        this.currentLang = lang;
	        localStorage.setItem('selectedLang', lang);

	        console.log(`언어 변경됨: ${lang}`);

	        // 2. 데이터 초기화 (새로운 언어 데이터를 불러오기 위함)
	        this.data = null;
	        
	        // 3. 세션 스토리지 클리어 (선택 사항)
	        // 만약 세션 스토리지에 'KO' 데이터만 저장되어 있다면, 
	        // 'EN'을 불러오기 위해 기존 캐시를 지워야 할 수도 있습니다.
	        // (구조에 따라 다르지만 안전하게 지우고 다시 로드)
	        sessionStorage.removeItem('i18nData'); 

	        // 4. 초기화 다시 실행 (새 언어로 데이터 로드 및 렌더링)
	        this.init();
	        
	        // [참고] 만약 페이지 전체를 새로고침하는 게 더 깔끔하다면 아래 한 줄만 써도 됩니다.
	        // location.reload(); 
	    }
			
}



// 실행
const i18n = new I18nManager();
document.addEventListener('DOMContentLoaded', () => {
    i18n.init();
});