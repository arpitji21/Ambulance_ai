interface LogoProps {
  /** 'dark' = black/red wordmark for light backgrounds. 'light' = white/red wordmark for dark backgrounds (e.g. the navy sidebar). */
  variant?: 'dark' | 'light';
  className?: string;
}

export function LogoMark({ className }: { className?: string }) {
  // Ascending/blocky mark echoing the stylized AI block
  return (
    <div className={`flex items-center gap-[4px] px-2 py-1 bg-transparent ${className ?? ''}`}>
      <span className="w-[10px] h-[24px] rounded-[1.5px] bg-[#E31E24]" />
      <span className="w-[10px] h-[24px] rounded-[1.5px] bg-[#E31E24]" />
    </div>
  );
}

export default function Logo({ variant = 'dark', className }: LogoProps) {
  const wordColor = variant === 'light' ? '#FFFFFF' : '#111318';
  const subColor = variant === 'light' ? '#CFE0F5' : '#475569';
  const red = '#E31E24';

  return (
    <svg 
      viewBox="0 0 210 68" 
      className={className} 
      role="img" 
      aria-label="LARK AI Healthcare"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* LARK Wordmark - High-Fidelity Geometric Paths to render identically on all systems */}
      <g fill={wordColor}>
        {/* L */}
        <path d="M 10 10 L 20 10 L 20 36 L 40 36 L 40 45 L 10 45 Z" />
        {/* A */}
        <path d="M 46 45 L 56 45 L 56 34 L 70 34 L 70 45 L 80 45 L 80 10 L 46 10 Z M 56 19 L 70 19 L 70 25 L 56 25 Z" />
        {/* R */}
        <path d="M 86 10 L 116 10 L 116 29 L 106 29 L 116 45 L 104 45 L 96 32 L 96 45 L 86 45 Z M 96 18 L 106 18 L 106 24 L 96 24 Z" />
        {/* K */}
        <path d="M 122 10 L 132 10 L 132 23 L 148 10 L 160 10 L 141 27 L 161 45 L 149 45 L 132 30 L 132 45 L 122 45 Z" />
      </g>

      {/* Stylized AI Block from the logo image */}
      <g fill={red}>
        {/* A in AI Block */}
        <rect x="166" y="10" width="8" height="35" rx="1" />
        <rect x="182" y="10" width="8" height="35" rx="1" />
        <rect x="166" y="10" width="24" height="8" rx="1" />
        <rect x="166" y="23" width="24" height="5" rx="0.5" />
        
        {/* i in AI Block */}
        <rect x="194" y="10" width="8" height="8" rx="1.5" />
        <rect x="194" y="21" width="8" height="24" rx="1" />
      </g>

      {/* HEALTHCARE Subtext - Modern Wide Spaced Sans-Serif */}
      <text
        x="10"
        y="62"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
        fontWeight="400"
        fontSize="11.5"
        letterSpacing="8.4"
        fill={subColor}
      >
        HEALTHCARE
      </text>
    </svg>
  );
}
