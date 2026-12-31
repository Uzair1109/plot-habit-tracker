import { ImageResponse } from "next/og";

export const alt = "Plot — your quiet life OS. Warm linen paper with sage typography and a bento dashboard preview.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const bars = [62, 84, 48, 92, 70, 56, 88];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#EAE7DF", color: "#262925", padding: 56, fontFamily: "Georgia, serif" }}>
        <div style={{ width: 500, display: "flex", flexDirection: "column", justifyContent: "space-between", paddingRight: 44 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 38, height: 38, borderRadius: 99, background: "#4F6354", display: "flex", alignItems: "center", justifyContent: "center", color: "#F4F1EA", fontSize: 26, fontFamily: "Arial" }}>p</div>
            <div style={{ fontSize: 31, letterSpacing: -2, color: "#262925" }}>plot.</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Arial", fontSize: 15, letterSpacing: 4, color: "#686B63", fontWeight: 700 }}>YOUR QUIET LIFE OS</div>
            <div style={{ fontSize: 76, lineHeight: 0.98, letterSpacing: -3.2, marginTop: 20 }}>Make room</div>
            <div style={{ fontSize: 76, lineHeight: 0.98, letterSpacing: -3.2, color: "#4F6354" }}>to grow.</div>
            <div style={{ fontFamily: "Arial", fontSize: 22, lineHeight: 1.45, color: "#686B63", marginTop: 26, maxWidth: 420 }}>
              Habits, time, goals, money and routines gathered onto one calm sheet of paper.
            </div>
          </div>
          <div style={{ fontFamily: "Arial", fontSize: 15, color: "#686B63" }}>Day · Habits · Calendar · Timer · Goals · Money · Vision · Routines</div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16, background: "#F4F1EA", border: "1px solid #D6D1C4", borderRadius: 30, padding: 26 }}>
          <div style={{ display: "flex", gap: 14, flex: 1 }}>
            <div style={{ flex: 1.5, background: "#4F6354", borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontFamily: "Arial", fontSize: 14, letterSpacing: 3, color: "#DDE3DD", fontWeight: 700 }}>TODAY&apos;S FOCUS</div>
              <div style={{ color: "#F4F1EA", fontSize: 36, lineHeight: 1.08, letterSpacing: -1.2 }}>Finish the studio case study.</div>
              <div style={{ display: "flex", gap: 8 }}>
                {["09:00", "11:30"].map((t) => <div key={t} style={{ fontFamily: "Arial", fontSize: 15, background: "rgba(244,241,234,0.16)", color: "#F4F1EA", padding: "8px 14px", borderRadius: 99 }}>{t}</div>)}
              </div>
            </div>
            <div style={{ flex: 1, background: "#E2DED4", borderRadius: 20, padding: 22, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontFamily: "Arial", fontSize: 14, letterSpacing: 3, color: "#686B63", fontWeight: 700 }}>CONSISTENCY</div>
              <div style={{ fontSize: 72, lineHeight: 1, letterSpacing: -3 }}>86%</div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 74 }}>
                {bars.map((h, i) => <div key={i} style={{ flex: 1, height: `${h}%`, background: i === 3 ? "#4F6354" : "#B7C2B7", borderRadius: 6 }} />)}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 14, height: 144 }}>
            <div style={{ flex: 1.3, background: "#EFEBE2", border: "1px solid #D6D1C4", borderRadius: 20, padding: 22, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontFamily: "Arial", fontSize: 14, letterSpacing: 3, color: "#686B63", fontWeight: 700 }}>THE BIG PICTURE</div>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                {[0.82, 0.64, 0.46].map((v, i) => (
                  <div key={i} style={{ width: 58, height: 58, borderRadius: 99, border: "8px solid #D6D1C4", borderTopColor: "#4F6354", borderRightColor: "#4F6354", borderBottomColor: i === 0 ? "#4F6354" : "#D6D1C4", transform: `rotate(${i * 24}deg)` }} />
                ))}
                <div style={{ display: "flex", flexDirection: "column", marginLeft: 6 }}>
                  <div style={{ fontSize: 34, letterSpacing: -1 }}>5 goals</div>
                  <div style={{ fontFamily: "Arial", fontSize: 15, color: "#686B63" }}>in steady motion</div>
                </div>
              </div>
            </div>
            <div style={{ flex: 1, background: "#DDE3DD", borderRadius: 20, padding: 22, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ fontFamily: "Arial", fontSize: 14, letterSpacing: 3, color: "#4F6354", fontWeight: 700 }}>NET SAVED</div>
              <div style={{ fontSize: 46, letterSpacing: -2, lineHeight: 1 }}>₹36,600</div>
              <div style={{ fontFamily: "Arial", fontSize: 15, color: "#4F6354" }}>↑ 8.4% vs last month</div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
