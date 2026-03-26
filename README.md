# Business Process Impact Control Center

생명보험 비즈니스 KPI를 공정관리(Process Control) 관점으로 모니터링/분석하는 React 대시보드입니다.

## 핵심 컨셉

- 이벤트(내부/외부/규제)가 KPI에 미치는 영향을 시계열로 해석
- 이벤트 중심 좌/우 윈도우 비교(Pre vs Post)
- KPI 기여도 분해(Attribution + Waterfall)
- 실제 관측 KPI(Observed)는 고정, 이벤트 토글은 분석 결과에만 반영

## 주요 기능

- **이벤트 관리**
  - 내부/외부/규제 카테고리 이벤트 토글
  - 이벤트 클릭 시 해당 시점 중심 자동 줌(좌/우 윈도우)
- **시계열 시각화**
  - KPI 라인(CSM, Retention, APE)
  - 이벤트 시점 마커(세로 라인) + 이벤트명 라벨
  - 드래그로 구간 선택
- **윈도우 분석**
  - 상단 Window를 기준으로 좌/우 반폭 비교
  - KPI + 이벤트별 도메인 세부지표 표시
- **기여도 분석**
  - 이벤트별 기여율(%), 기여값
  - 0축 기준 상/하 Diverging Waterfall

## 도메인 세부 지표 예시

- STT Needs Keyword Share
- Product Cannibalization Rate
- Quote-to-Issue Rate
- Digital Journey Drop-off
- Underwriting Turnaround
- 13M Persistency
- Surrender Rate
- Compliance Defect Rate

## 기술 스택

- React + Vite
- Tailwind CSS
- Recharts
- Lucide React

## 로컬 실행

```bash
npm install
npm run dev
```

- 개발 서버: `http://localhost:5173`

## 빌드

```bash
npm run build
npm run preview
```

## Vercel 배포 가이드

### 1) GitHub 업로드

```bash
git init
git add .
git commit -m "Initial business control center dashboard"
git branch -M main
git remote add origin <YOUR_GITHUB_REPO_URL>
git push -u origin main
```

### 2) Vercel 연동

1. [Vercel](https://vercel.com) 로그인
2. **Add New > Project**
3. GitHub 레포 선택
4. Build 설정 확인
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. Deploy

### 3) SPA 라우팅(옵션)

React Router 사용 시 `vercel.json` 추가:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/" }
  ]
}
```

## 프로젝트 구조

```text
src/
  components/
    BusinessControlCenter.jsx
  lib/
    ImpactEngine.js
  App.jsx
  main.jsx
  index.css
```

## 참고

- 이벤트/지표는 모두 Mock 데이터 기반이며, `src/lib/ImpactEngine.js`에서 확장 가능합니다.
- 실제 운영 데이터 연결 시 `generateMockSeries()`를 API 응답 기반 데이터 파이프라인으로 교체하면 됩니다.
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
