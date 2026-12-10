type ShinyTextProps = {
  text: string;
  className?: string;
  speed?: number;
  disabled?: boolean;
};

export default function ShinyText({ text, className = "", speed = 5, disabled = false }: ShinyTextProps) {
  return (
    <span
      className={`shiny-text${disabled ? " shiny-text--disabled" : ""}${className ? ` ${className}` : ""}`}
      style={{ animationDuration: `${speed}s` }}
    >
      {text}
    </span>
  );
}
