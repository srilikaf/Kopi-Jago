import defaultTheme from "tailwindcss/defaultTheme";

export default {
    content: ["./resources/**/*.blade.php", "./resources/**/*.{js,jsx}"],
    theme: {
        extend: {
            colors: {
                primary: "#3D2418",
                secondary: "#A66B45",
                background: "#FAF9F6",
                surface: { DEFAULT: "#FFFFFF", muted: "#F5F3EF" },
                accent: "#F5EFE6",
                ink: "#252525",
                muted: "#737373",
                line: "#E5E2DE",
                success: {
                    DEFAULT: "#15803D",
                    soft: "#DCFCE7",
                    ink: "#14532D",
                },
                warning: {
                    DEFAULT: "#D97706",
                    soft: "#FEF3C7",
                    ink: "#78350F",
                },
                danger: { DEFAULT: "#DC2626", soft: "#FEE2E2", ink: "#7F1D1D" },
            },
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', ...defaultTheme.fontFamily.sans],
                mono: ['"Spline Sans Mono"', ...defaultTheme.fontFamily.mono],
            },
        },
    },
    plugins: [],
};
