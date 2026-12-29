import type { Metadata } from "next";
import { notoThai, preloadFonts } from "./fonts";

import "./globals.css";

export const metadata: Metadata = {
  title: "NODAL — Engineering Room",
  description: "พื้นที่ปฏิบัติการสำหรับทีม engineering และ AI ที่เปลี่ยน context ให้เป็น execution",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  preloadFonts(notoThai);
  return (
    <html lang="th" className={notoThai.variable}>
      <body>
        <a className="skip-link" href="#main">ข้ามไปยังเนื้อหา</a>
        {children}
      </body>
    </html>
  );
}
