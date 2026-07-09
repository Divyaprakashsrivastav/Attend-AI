"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionContainer } from "@/components/common/section-container";
import { SectionHeader } from "@/components/common/section-header";
import { FAQ_ITEMS } from "@/constants/landing";

export function FAQ() {
  return (
    <SectionContainer id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently asked"
        highlight="questions"
        description="Everything you need to know about AttendAI."
      />

      <div className="mx-auto max-w-2xl">
        <Accordion type="single" collapsible className="w-full">
          {FAQ_ITEMS.map((item, index) => (
            <AccordionItem key={item.question} value={`item-${index}`}>
              <AccordionTrigger className="text-left">
                {item.question}
              </AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </SectionContainer>
  );
}
