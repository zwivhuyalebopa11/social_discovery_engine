import "./globals.css";
import Navbar from "@/components/navbar";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">z
      <body>
        <Navbar />
        {children}
      </body>
    </html>
  );
}