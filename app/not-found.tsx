import Link from "next/link";

// Not-found page: the root layout's skip link targets the main landmark below (ADR-0007 design floor).
export default function NotFound() {
  return (
    <main id="main" className="workspace-unavailable">
      <h1>ไม่พบหน้านี้</h1>
      <p>ลิงก์นี้ไม่มีในระบบ</p>
      <Link className="inline-action" href="/">กลับหน้าแรก</Link>
    </main>
  );
}
