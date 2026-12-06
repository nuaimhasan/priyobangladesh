import tailwindcssNesting from "tailwindcss/nesting/index.js";

export default {
  plugins: {
    "tailwindcss/nesting": tailwindcssNesting(),
    tailwindcss: {},
    autoprefixer: {},
  },
};
