import React from "react";

interface AnimatedGradientHeadingProps {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
}

/**
 * AnimatedGradientHeading - White text with a blue color that scans through each letter, one at a time. No background, no glow, no blue outside the font.
 * Usage: <AnimatedGradientHeading as="h1">Your Text</AnimatedGradientHeading>
 */
const AnimatedGradientHeading: React.FC<AnimatedGradientHeadingProps> = ({
  children,
  className = "",
  as: Tag = "h1",
}) => {
  // Only support string children for animation
  const text = typeof children === "string" ? children : React.Children.toArray(children).join("");
  const duration = 4; // seconds for a full scan (slower)
  return React.createElement(
    Tag,
    {
      className: `
        relative
        font-extrabold
        text-2xl md:text-4xl
        px-2 py-2
        rounded-xl
        overflow-visible
        whitespace-pre
        ${className}
      `,
      style: {},
    },
    <>
      {Array.from(text).map((char, i) => (
        <span
          key={i}
          className="inline-block animated-scan-letter"
          style={{
            color: "#fff",
            animation: `scanLetter ${duration}s linear infinite`,
            animationDelay: `${(i * duration) / text.length}s`,
          }}
        >
          {char}
        </span>
      ))}
      <style>{`
        @keyframes scanLetter {
          0% { color: #fff; }
          8% { color: #38bdf8; }
          20% { color: #38bdf8; }
          28% { color: #fff; }
          100% { color: #fff; }
        }
      `}</style>
    </>
  );
};

export default AnimatedGradientHeading; 