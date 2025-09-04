#!/bin/bash

# FOUC 방지 패턴을 모든 HTML 파일에 적용하는 스크립트
# 이미 적용된 파일은 건너뜁니다

TEMPLATE_DIR="/mnt/d/workspace/2_Project/25.09_CouponDeliverySystem/frontend-template"

# FOUC 방지 코드
FOUC_STYLE='  <!-- FOUC 방지 인라인 스타일 -->
  <style>
  html { visibility: hidden; opacity: 0; }
  html.theme-ready { visibility: visible; opacity: 1; transition: opacity 0.3s ease; }
  </style>

  <!-- FOUC 방지 스크립트 -->
  <script src="../js/fouc-prevention.js"></script>'

# 모든 HTML 파일 찾기
find "$TEMPLATE_DIR/shared" -name "*.html" -type f | while read -r file; do
    # 이미 FOUC 방지가 적용되었는지 확인
    if grep -q "FOUC 방지" "$file"; then
        echo "✓ Already applied: $(basename "$file")"
        continue
    fi
    
    # 백업 생성
    cp "$file" "${file}.backup"
    
    # theme-loader.js 라인 찾기
    if grep -q 'src="../js/theme-loader.js"' "$file"; then
        # theme-loader.js 앞에 FOUC 방지 코드 삽입
        sed -i '/src="..\/js\/theme-loader.js"/i\'"$FOUC_STYLE"'\n' "$file"
        echo "✓ Updated: $(basename "$file")"
    else
        echo "⚠ No theme-loader.js found in: $(basename "$file")"
    fi
done

echo "FOUC prevention pattern has been applied to all HTML files!"