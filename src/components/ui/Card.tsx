export type CardProps = React.HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "article";
};

export function Card({ as: Tag = "div", className = "", children, ...props }: CardProps) {
  return (
    <Tag className={`rounded-2xl bg-surface shadow-card ${className}`} {...props}>
      {children}
    </Tag>
  );
}
