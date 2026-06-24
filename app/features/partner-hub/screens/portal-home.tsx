import { Link } from "react-router";

export default function PartnerHubHome() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col justify-center gap-4 px-6 py-16">
      <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
        THEKIE Partner Hub
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Partner Hub prototype
      </h1>
      <p className="text-muted-foreground">
        파트너/관리자 포털 UI는 아직 React Router로 이전 중입니다. 현재 메인
        화면은 Supaplate feature 폴더 안의 Vite 프로토타입에서 개발합니다.
      </p>
      <div className="rounded-lg border bg-card p-4 text-sm">
        <p className="font-medium">로컬 실행</p>
        <code className="mt-2 block rounded bg-muted px-3 py-2">
          npm run dev:partner-hub
        </code>
        <p className="mt-3 text-muted-foreground">
          코드 위치: <code>app/features/partner-hub/src</code>
        </p>
      </div>
      <Link to="/" className="text-sm text-primary underline-offset-4 hover:underline">
        Supaplate home으로 돌아가기
      </Link>
    </main>
  );
}
