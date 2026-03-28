import re

with open("src/views/SettingsView/SettingsPanel.jsx", "r") as f:
    code = f.read()

# 1. extract the Section component (using regex)
old_section_regex = r"  const Section = \(\{ title, children, group = \"appearance\", icon = \"more\" \}\) => \{.*?  \};\n"

new_section_code = """
export const Section = ({ title, children, group = "appearance", icon = "more", settingsTab, bg, accent, isMobile }) => {
  if (settingsTab !== group) return null;
  return (
    <div className="section-card" style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 14, padding: "16px", marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <span style={{ width: 24, height: 24, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `1px solid ${accent}66`, background: accent + "1a", color: accent }}>
          <SettingsGlyph icon={icon} size={13} color={accent} />
        </span>
        <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: accent, textTransform: "uppercase", letterSpacing: 1 }}>{title}</div>
      </div>
      {children}
    </div>
  );
};
"""

# Replace Section body with empty string
code = re.sub(old_section_regex, "", code, flags=re.DOTALL)

# Prepend the new Section component before SettingsPanel
code = code.replace("export function SettingsPanel", new_section_code + "\nexport function SettingsPanel")

# Add props to all occurrences
code = code.replace("<Section ", "<Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} ")

with open("src/views/SettingsView/SettingsPanel.jsx", "w") as f:
    f.write(code)

print("done")
