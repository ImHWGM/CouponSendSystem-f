/**
 * FOUC Prevention Helper
 * 빠른 초기 로딩과 부드러운 전환을 위한 헬퍼 스크립트
 */

(function() {
    'use strict';
    
    // 초기 인라인 스타일 즉시 적용
    const inlineStyle = document.createElement('style');
    inlineStyle.id = 'fouc-prevention';
    inlineStyle.textContent = `
        /* 초기 로딩 중 화면 숨김 */
        html {
            visibility: hidden;
            opacity: 0;
        }
        
        /* 로딩 인디케이터 */
        html::before {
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
        }
        
        /* 로딩 텍스트 */
        html::after {
            content: 'Loading...';
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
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
        
        /* 로드 완료 후 부드러운 전환 */
        html.theme-ready {
            visibility: visible;
            opacity: 1;
            transition: opacity 0.3s ease-in-out;
        }
        
        html.theme-ready::before,
        html.theme-ready::after {
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.3s ease-in-out, visibility 0.3s;
        }
    `;
    
    // 가장 먼저 스타일 적용
    if (document.head) {
        document.head.insertBefore(inlineStyle, document.head.firstChild);
    } else {
        document.addEventListener('DOMContentLoaded', function() {
            document.head.insertBefore(inlineStyle, document.head.firstChild);
        });
    }
    
    // 테마 로드 완료 감지
    document.addEventListener('themeLoaded', function() {
        // 부드러운 전환을 위한 약간의 지연
        setTimeout(function() {
            document.documentElement.classList.add('theme-ready');
            
            // 전환 완료 후 인라인 스타일 제거
            setTimeout(function() {
                const preventionStyle = document.getElementById('fouc-prevention');
                if (preventionStyle) {
                    preventionStyle.remove();
                }
            }, 350);
        }, 100);
    });
    
    // 폴백: 3초 후 자동으로 화면 표시
    setTimeout(function() {
        if (!document.documentElement.classList.contains('theme-ready')) {
            document.documentElement.classList.add('theme-ready');
            console.warn('FOUC Prevention: Fallback triggered after 3 seconds');
        }
    }, 3000);
})();