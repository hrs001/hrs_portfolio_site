import type { BeyondContent } from "@/types/beyond";

/** Development fallback — mirrors backend/data/beyond_snapshot.json */

export const beyondContentFixture: BeyondContent = {
  philosophy: [
    {
      id: "phil-quote-1",
      variant: "quote",
      title: null,
      body: "{{ A personal belief or perspective placeholder — replace via Google Sheets. }}",
      emphasis: ["{{ emphasis }}"],
      image_url: null,
      icon: null,
      sort_order: 1,
    },
    {
      id: "phil-principle-1",
      variant: "principle",
      title: "{{ Principle title }}",
      body: "{{ Concise explanation of a personal principle. }}",
      emphasis: [],
      image_url: null,
      icon: "compass",
      sort_order: 2,
    },
  ],
  interests: [
    {
      interest_id: "int-1",
      title: "{{ Interest A }}",
      description: "{{ Short description of an interest or hobby. }}",
      image_url: null,
      icon: "camera",
      layout_variant: "feature",
      sort_order: 1,
    },
    {
      interest_id: "int-2",
      title: "{{ Interest B }}",
      description: "{{ Another interest placeholder. }}",
      image_url: null,
      icon: "music",
      layout_variant: "default",
      sort_order: 2,
    },
    {
      interest_id: "int-3",
      title: "{{ Interest C }}",
      description: "{{ Supporting description. }}",
      image_url: null,
      icon: "book-open",
      layout_variant: "tall",
      sort_order: 3,
    },
  ],
  inspiration: [
    {
      id: "read-1",
      title: "{{ Resource title }}",
      category: "book",
      attribution: "{{ Author }}",
      cover_image_url: null,
      display_cover_url: null,
      description: "{{ Why this source matters. }}",
      reflection: null,
      url: null,
      sort_order: 1,
    },
  ],
  contact: { email: null, methods: [] },
  social_links: [],
  personal_resources: [],
  terminal_closing: {
    sign_off: "{{ Closing sign-off placeholder }}",
    command_line: "> Thanks for exploring my world.",
  },
};