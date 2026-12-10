import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import styled from "styled-components";

const Trigger = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
`;
const Actions = styled.div`
  position: absolute;
  /* Anchor to the sticky chat header, independently of its trigger padding. */
  top: calc(100% - 4px);
  right: 16px;
  width: 148px;
  box-sizing: border-box;
  padding: 4px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 0 14px rgba(29, 32, 36, 0.12);
`;
const Action = styled.button`
  display: block;
  width: 100%;
  border: 0;
  padding: 12px 16px;
  border-radius: 8px;
  background: transparent;
  color: #2f343c;
  text-align: left;
  font: 500 16px/24px Pretendard, sans-serif;
  &:disabled { color: #99a2ad; }
`;

export default function ChatActionMenu({ icon, items }: {
  icon: ReactNode;
  items: { label: string; disabled?: boolean; onSelect: () => void }[];
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [open]);

  return (
    <div ref={root}
      onBlur={(event) => {
        // WebKit can blur a focused trigger with no next target before firing the tapped action.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}>
      <Trigger type="button" aria-label="채팅 더보기" aria-expanded={open}
        aria-controls={open ? id : undefined} ref={trigger} onClick={() => setOpen(!open)}>
        {icon}
      </Trigger>
      {open && <Actions id={id} role="group" aria-label="채팅방 메뉴">
        {items.map(item => <Action type="button" key={item.label} disabled={item.disabled}
          onClick={() => { setOpen(false); trigger.current?.focus(); item.onSelect(); }}>
          {item.label}
        </Action>)}
      </Actions>}
    </div>
  );
}
