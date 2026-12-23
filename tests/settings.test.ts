import { describe, expect, it } from "vitest";
import { normalizeSettings } from "../src/settings/defaults";

describe("settings", () => {
  it("normalizes missing and invalid values to usable defaults", () => {
    expect(
      normalizeSettings({
        dailyFolder: "",
        weekStartsOn: "invalid",
      composerTags: [],
      }),
    ).toMatchObject({
      dailyFolder: "Inkprint",
      language: "auto",
      dailyHeading: "## 记录",
      weekStartsOn: "monday",
      keepFocusAfterSave: true,
      recognizeLegacyEntries: true,
      entryMetaLabel: "",
      composerTags: ["此刻的心情", "对明天说句话", "最想记录的瞬间"],
    });
  });

  it("accepts custom composer tags", () => {
    expect(
      normalizeSettings({
        composerTags: ["灵感", "#复盘", " 灵感 "],
      }).composerTags,
    ).toEqual(["灵感", "复盘"]);
  });

  it("uses English defaults when English is selected", () => {
    expect(normalizeSettings({ language: "en" })).toMatchObject({
      language: "en",
      dailyHeading: "## Journal",
      composerTags: ["How-I-feel", "Note-to-tomorrow", "Moment-to-remember"],
    });
  });

  it("normalizes share card customization", () => {
    expect(
      normalizeSettings({
        shareFooterText: "  写给未来的自己  ",
        shareQrEnabled: false,
        shareQrUrl: "  https://obsidian.md/plugins?id=inkprint  ",
        shareCardStyle: "minimal",
        shareMascotEnabled: false,
      }),
    ).toMatchObject({
      shareFooterText: "写给未来的自己",
      shareQrEnabled: false,
      shareQrUrl: "https://obsidian.md/plugins?id=inkprint",
      shareCardStyle: "minimal",
      shareMascotEnabled: false,
    });
    expect(normalizeSettings({ shareCardStyle: "invalid" }).shareCardStyle).toBe(
      "playful",
    );
  });

  it("allows customizing or hiding the regular entry card label", () => {
    expect(normalizeSettings({ entryMetaLabel: "  我的随笔  " }).entryMetaLabel).toBe(
      "我的随笔",
    );
    expect(
      normalizeSettings({ entryMetaLabel: "123456789012345678901234567890" })
        .entryMetaLabel,
    ).toBe("123456789012345678901234");
  });
});
