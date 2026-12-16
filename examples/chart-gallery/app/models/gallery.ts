export const chartTypes = ["line", "bar", "doughnut", "pie"] as const;
export type ChartType = (typeof chartTypes)[number];

export function galleryData() {
  return {
    weeks: [
      { date: "Apr 6", opened: 118, resolved: 104 },
      { date: "Apr 13", opened: 132, resolved: 119 },
      { date: "Apr 20", opened: 124, resolved: 127 },
      { date: "Apr 27", opened: 145, resolved: 133 },
      { date: "May 4", opened: 138, resolved: 142 },
      { date: "May 11", opened: 157, resolved: 146 },
      { date: "May 18", opened: 150, resolved: 152 },
      { date: "May 25", opened: 169, resolved: 161 },
    ],
    channels: [
      { name: "Email", tickets: 237 }, { name: "In-app", tickets: 170 },
      { name: "Chat", tickets: 129 }, { name: "Web", tickets: 78 },
    ],
    priorities: [
      { name: "Normal", tickets: 375 }, { name: "High", tickets: 142 },
      { name: "Low", tickets: 75 }, { name: "Urgent", tickets: 22 },
    ],
  };
}

export type GalleryData = ReturnType<typeof galleryData>;
