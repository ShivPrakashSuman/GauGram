"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="accordion faq-accordion" id="faqAccordion">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="accordion-item mb-3 border rounded overflow-hidden">
            <h2 className="accordion-header">
              <button
                type="button"
                className={cn(
                  "accordion-button w-100 text-start px-4 py-3 fw-semibold",
                  !isOpen && "collapsed"
                )}
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
              >
                {item.q}
              </button>
            </h2>
            <div
              className={cn(
                "accordion-collapse overflow-hidden transition-all duration-300",
                isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              )}
            >
              <div className="accordion-body px-4 pb-4">{item.a}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
