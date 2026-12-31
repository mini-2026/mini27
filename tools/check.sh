#!/bin/sh
# 보안 점검: 문제 있는 줄만 출력, 없으면 ✅ 항목명
cd "$(dirname "$0")/.." || exit 1
A=android/assets; M=native/src/main/AndroidManifest.xml
chk(){ n="$1"; shift; out=$("$@" 2>/dev/null); if [ -n "$out" ]; then echo "❗ $n"; echo "$out" | head -5; else echo "✅ $n"; fi; }
chk "비밀 정보" grep -rnIiE "(api[_-]?key|secret|token|password)\s*[:=]\s*['\"][A-Za-z0-9_\-]{12,}" $A tools .github
chk "AI 호출 없음" grep -rnIiE "openai|anthropic|generativelanguage|claude\.ai" $A
chk "위험 코드" grep -rnIE "eval\(|new Function|\.innerHTML\s*=|document\.write" $A
chk "http 주소" sh -c "grep -rnoIE 'http://[^\"'\'' )]+' $A | grep -vE 'www.w3.org/|fonts/.*[.]txt'"
chk "외부 스크립트" grep -rnIE "<script[^>]+src=\"https?:" $A
chk "CSP" sh -c "grep -q \"Content-Security-Policy\" $A/index.html || echo 'index.html CSP 없음'"
chk "debuggable" grep -n "android:debuggable=\"true\"" $M
chk "cleartext 차단" sh -c "grep -q 'usesCleartextTraffic=\"false\"' $M || echo 'usesCleartextTraffic=false 없음'"
chk "allowBackup" sh -c "grep -q 'allowBackup=\"false\"' $M || echo 'allowBackup=false 없음'"
chk "exported 화면" sh -c "grep -o '<[a-z]* [^>]*exported=\"true\"[^>]*' $M | grep -v MainActivity"
chk "권한" sh -c "grep -o 'android.permission.[A-Z_]*' $M | sort -u | grep -vE 'INTERNET|POST_NOTIFICATIONS|SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM|RECEIVE_BOOT_COMPLETED|WAKE_LOCK|REQUEST_INSTALL_PACKAGES'"
chk "provider 잠금" sh -c "grep -o '<provider [^>]*' $M | grep -v 'exported=\"false\"'"
J=native/src/main/java/io/github/mini2026/mini27/MainActivity.java
chk "앱 안 바로 설치 없음" sh -c "grep -l 'REQUEST_INSTALL_PACKAGES\|package-archive\|PackageInstaller\|installUpdate' $M $J 2>/dev/null"
chk "웹 화면 파일 접근 차단" sh -c "grep -q 'setAllowFileAccess(false)' $J && grep -q 'setAllowContentAccess(false)' $J || echo 'WebView 파일 접근 설정 확인 필요'"
chk "서명 키 확인" sh -c "grep -q 'sha256sum -c' .github/workflows/build.yml || echo 'build.yml 키 비교 없음'"
chk "글꼴 글자" python3 tools/font.py --check
chk "버전 표시" python3 tools/syncver.py --check
echo "✅ 서명 키: GitHub Secret(SIGNING_KEY_B64)에서 읽고, 예전 키와 같은지 빌드 때 확인"
