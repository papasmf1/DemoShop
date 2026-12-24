"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty">
      페이지를 불러올 수 없습니다. <button onClick={reset}>다시 시도</button>
    </div>
  );
}
