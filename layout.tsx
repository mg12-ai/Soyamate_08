export const metadata = { title: "PipeConnect" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", maxWidth: 720, margin: "0 auto", padding: 16 }}>
        {children}
      </body>
    </html>
  );
}
