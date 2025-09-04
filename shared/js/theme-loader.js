/**
 * 멀티테넌트 테마 로딩 시스템
 * 서브도메인 기반으로 회사별 CSS 테마를 동적으로 로드합니다.
 */

class ThemeLoader {
    constructor() {
        this.corpCode = null;
        this.baseThemePath = '/themes';
        this.fallbackCorpCode = 'base'; // 기본 테마
        this.initializeLoadingScreen();
    }

    /**
     * 초기 로딩 화면을 설정합니다.
     */
    initializeLoadingScreen() {
        // body에 초기 로딩 클래스 추가
        if (document.body) {
            document.body.classList.add('theme-loading');
        }
    }

    /**
     * 현재 도메인에서 corp_code를 추출합니다.
     */
    extractCorpCode() {
        const hostname = window.location.hostname;
        console.log('ThemeLoader: hostname detected =', hostname);

        // 개발 환경 처리
        if (hostname === 'localhost' || hostname.startsWith('127.0.0.1') || hostname.startsWith('192.168.')) {
            console.log('ThemeLoader: Development environment detected');
            // URL에서 corpCode 파라미터 확인
            const urlParams = new URLSearchParams(window.location.search);
            const corpCodeParam = urlParams.get('corpCode');
            if (corpCodeParam) {
                console.log('ThemeLoader: corpCode from URL parameter =', corpCodeParam);
                return corpCodeParam;
            }
            // 개발 환경에서 기본 테마 사용
            return this.fallbackCorpCode;
        }

        // 프로덕션 환경: 서브도메인에서 추출
        const parts = hostname.split('.');
        if (parts.length >= 3) {
            const subdomain = parts[0];
            // www는 무시
            if (subdomain !== 'www') {
                console.log('ThemeLoader: corpCode from subdomain =', subdomain);
                return subdomain;
            }
        }

        console.log('ThemeLoader: No corpCode found, using fallback =', this.fallbackCorpCode);
        return this.fallbackCorpCode;
    }

    /**
     * Critical CSS를 인라인으로 추가합니다.
     */
    injectCriticalCSS() {
        const criticalCSS = `
            .theme-loading {
                visibility: hidden;
                opacity: 0;
            }
            .theme-loading::before {
                content: '';
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: #fff;
                z-index: 999999;
                visibility: visible;
                opacity: 1;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .theme-loading::after {
                content: 'Loading...';
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: 14px;
                color: #666;
                z-index: 999999;
                visibility: visible;
                opacity: 1;
                animation: pulse 1.5s ease-in-out infinite;
            }
            @keyframes pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.5; }
            }
            body:not(.theme-loading) {
                visibility: visible;
                opacity: 1;
                transition: opacity 0.3s ease-in-out;
            }
            
            /* Critical Layout CSS - 레이아웃 깨짐 방지 */
            .br-logo { 
                position: fixed; 
                top: 0; 
                left: 0; 
                width: 230px; 
                height: 60px; 
                z-index: 1000; 
                background-color: #141d28;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .br-sideleft { 
                position: fixed; 
                top: 60px; 
                left: 0; 
                width: 230px; 
                height: calc(100vh - 60px); 
                z-index: 999; 
                background-color: #141d28;
            }
            .br-header { 
                position: fixed; 
                top: 0; 
                left: 230px; 
                right: 0; 
                height: 60px; 
                z-index: 998; 
                background-color: #0866C6;
            }
            .br-mainpanel { 
                margin-left: 230px !important; 
                margin-top: 60px !important; 
                min-height: calc(100vh - 60px);
            }
            
            /* 모바일 반응형 처리 */
            @media (max-width: 991.98px) {
                .br-mainpanel { 
                    margin-left: 0 !important; 
                }
                .br-header {
                    left: 0;
                }
                .br-sideleft {
                    left: -230px;
                    transition: left 0.2s ease-in-out;
                }
                /* 모바일에서 사이드바 열릴 때 */
                .show-left .br-sideleft {
                    left: 0;
                }
                .show-left .br-mainpanel,
                .show-left .br-header {
                    transform: translateX(230px);
                }
            }
        `;
        
        const style = document.createElement('style');
        style.id = 'critical-css';
        style.textContent = criticalCSS;
        document.head.insertBefore(style, document.head.firstChild);
    }

    /**
     * CSS 파일을 동적으로 로드합니다.
     */
    loadCSS(cssPath, id = null, isPreload = false) {
        return new Promise((resolve, reject) => {
            // 이미 로드된 동일한 CSS가 있다면 제거
            if (id) {
                const existing = document.getElementById(id);
                if (existing) {
                    existing.remove();
                }
            }

            const link = document.createElement('link');
            link.rel = isPreload ? 'preload' : 'stylesheet';
            link.as = isPreload ? 'style' : undefined;
            link.type = 'text/css';
            link.href = cssPath;
            if (id) link.id = id;

            link.onload = () => {
                console.log('ThemeLoader: CSS loaded successfully =', cssPath);
                if (isPreload) {
                    // preload가 완료되면 실제 stylesheet로 변경
                    link.rel = 'stylesheet';
                    link.as = undefined;
                }
                resolve(cssPath);
            };

            link.onerror = () => {
                console.error('ThemeLoader: Failed to load CSS =', cssPath);
                reject(new Error(`Failed to load CSS: ${cssPath}`));
            };

            document.head.appendChild(link);
        });
    }

    /**
     * 회사 로고를 동적으로 설정합니다.
     */
    loadCompanyLogo() {
        const logoElements = document.querySelectorAll('.company-logo, .logo img, [data-logo="company"]');
        const logoPath = `${this.baseThemePath}/${this.corpCode}/logo.png`;
        
        logoElements.forEach(img => {
            img.src = logoPath;
            img.onerror = () => {
                console.warn(`ThemeLoader: Company logo not found at ${logoPath}, using fallback`);
                img.src = `${this.baseThemePath}/${this.fallbackCorpCode}/logo.png`;
            };
        });

        if (logoElements.length > 0) {
            console.log(`ThemeLoader: Logo updated for ${logoElements.length} elements`);
        }
    }

    /**
     * 회사명을 동적으로 설정합니다.
     */
    async loadCompanyInfo() {
        try {
            // 회사 정보 API 호출 (기존 API 활용)
            const response = await fetch(`/idx/index-info`);
            if (!response.ok) throw new Error('Failed to fetch company info');
            
            const data = await response.json();
            const company = data.companyList?.find(c => c.corpCode === this.corpCode);
            
            if (company) {
                // 회사명 업데이트
                const companyNameElements = document.querySelectorAll('.company-name, [data-company="name"]');
                companyNameElements.forEach(element => {
                    element.textContent = company.companyName;
                });

                // 페이지 타이틀 업데이트
                document.title = document.title.replace(/^[^-]*/, company.companyName);
                
                console.log(`ThemeLoader: Company info updated for ${company.companyName}`);
            }
        } catch (error) {
            console.warn('ThemeLoader: Failed to load company info:', error);
        }
    }

    /**
     * Critical CSS 파일들을 preload합니다.
     */
    preloadCriticalCSS() {
        const criticalFiles = ['theme.css', 'main.css', 'components.css'];
        criticalFiles.forEach(fileName => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'style';
            link.href = `${this.baseThemePath}/${this.corpCode}/${fileName}`;
            document.head.appendChild(link);
        });
    }

    /**
     * 메인 테마 로딩 함수
     */
    async loadTheme() {
        try {
            // Critical CSS 먼저 주입
            this.injectCriticalCSS();
            
            this.corpCode = this.extractCorpCode();
            console.log('ThemeLoader: Loading theme for corpCode =', this.corpCode);

            // Critical CSS preload 시작
            this.preloadCriticalCSS();

            // 1단계: 핵심 레이아웃 CSS 먼저 로드 (동기적으로)
            const criticalFiles = [
                'main.css',         // 메인 스타일 (구 gallup.css) - 레이아웃 포함
            ];

            for (const fileName of criticalFiles) {
                const cssPath = `${this.baseThemePath}/${this.corpCode}/${fileName}`;
                try {
                    await this.loadCSS(cssPath, `theme-${fileName.replace('.css', '')}`);
                    console.log(`ThemeLoader: Critical CSS loaded: ${fileName}`);
                } catch (error) {
                    // 파일이 없으면 fallback 시도
                    const fallbackPath = `${this.baseThemePath}/${this.fallbackCorpCode}/${fileName}`;
                    console.warn(`ThemeLoader: ${fileName} not found for ${this.corpCode}, trying fallback`);
                    try {
                        await this.loadCSS(fallbackPath, `theme-${fileName.replace('.css', '')}`);
                    } catch (fallbackError) {
                        console.warn(`ThemeLoader: Fallback ${fileName} also not found`);
                    }
                }
            }

            // 2단계: 나머지 CSS 파일들 병렬 로드
            const remainingFiles = [
                'theme.css',        // 커스텀 테마
                'components.css',   // 컴포넌트 스타일 (구 gallup.oreo.css)
                'ionicons.min.css', // 아이콘 폰트
                'responsibeAdmin.css', // 관리자 반응형
                'responsibeUser.css'   // 유저 반응형
            ];

            const loadPromises = remainingFiles.map(async (fileName) => {
                const cssPath = `${this.baseThemePath}/${this.corpCode}/${fileName}`;
                try {
                    await this.loadCSS(cssPath, `theme-${fileName.replace('.css', '')}`);
                } catch (error) {
                    // 파일이 없으면 fallback 시도
                    const fallbackPath = `${this.baseThemePath}/${this.fallbackCorpCode}/${fileName}`;
                    console.warn(`ThemeLoader: ${fileName} not found for ${this.corpCode}, trying fallback`);
                    try {
                        await this.loadCSS(fallbackPath, `theme-${fileName.replace('.css', '')}`);
                    } catch (fallbackError) {
                        console.warn(`ThemeLoader: Fallback ${fileName} also not found`);
                    }
                }
            });

            // 나머지 CSS 로드 완료까지 대기
            await Promise.allSettled(loadPromises);

            // 로고 및 회사 정보 로드
            this.loadCompanyLogo();
            await this.loadCompanyInfo();

            // 테마 로드 완료 이벤트 발생
            document.dispatchEvent(new CustomEvent('themeLoaded', {
                detail: { corpCode: this.corpCode }
            }));

            console.log('ThemeLoader: Theme loading completed for', this.corpCode);
            
            // 로딩 화면 제거 (부드러운 전환)
            setTimeout(() => {
                document.body.classList.remove('theme-loading');
            }, 100);

        } catch (error) {
            console.error('ThemeLoader: Failed to load theme:', error);
        }
    }

    /**
     * 다른 회사 테마로 동적 전환 (개발/테스트용)
     */
    async switchTheme(newCorpCode) {
        this.corpCode = newCorpCode;
        console.log('ThemeLoader: Switching to theme =', newCorpCode);
        await this.loadTheme();
    }
}

// 전역 ThemeLoader 인스턴스
window.themeLoader = new ThemeLoader();

// 즉시 실행 함수로 초기화 가속화
(function() {
    // body가 준비되면 로딩 클래스 추가
    if (document.body) {
        document.body.classList.add('theme-loading');
    } else {
        // body가 아직 없으면 MutationObserver로 감지
        const observer = new MutationObserver((mutations, obs) => {
            if (document.body) {
                document.body.classList.add('theme-loading');
                obs.disconnect();
            }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }
})();

// DOM 로드 완료 시 자동으로 테마 로드
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.themeLoader.loadTheme();
    });
} else {
    // 이미 로드된 경우 즉시 실행
    window.themeLoader.loadTheme();
}

// 개발자를 위한 유틸리티 함수들
window.switchTheme = (corpCode) => window.themeLoader.switchTheme(corpCode);
window.getCurrentTheme = () => window.themeLoader.corpCode;