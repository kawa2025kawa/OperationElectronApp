// src/renderer/components/ui/tabs/AnimatedTabs.tsx

import { memo, type ReactNode } from "react";
import { motion } from "motion/react";
import { Tabs } from "@base-ui/react/tabs";
import * as styles from "./animatedTabs.css";

interface AnimatedTabItem {
  readonly id: number;
  readonly label: ReactNode;
}

export interface AnimatedTabsProps {
  readonly layoutId: string;
  readonly tabs: readonly AnimatedTabItem[];
  readonly selectedIndex: number;
  readonly onChange: (index: number) => void;
  readonly tabBarClassName?: string;
  readonly tabButtonClassName?: string;
  readonly children: ReactNode;
}

export const AnimatedTabs = memo(function AnimatedTabs({
  layoutId,
  tabs,
  selectedIndex,
  onChange,
  tabBarClassName,
  tabButtonClassName,
  children,
}: AnimatedTabsProps) {
  const combinedTabBarClassName = tabBarClassName
    ? `${styles.tabBar} ${tabBarClassName}`
    : styles.tabBar;

  const combinedTabButtonClassName = tabButtonClassName
    ? `${styles.tabButton} ${tabButtonClassName}`
    : styles.tabButton;

  return (
    <Tabs.Root
      className={styles.root}
      value={selectedIndex}
      onValueChange={(value) => onChange(Number(value))}
    >
      <Tabs.List className={combinedTabBarClassName}>
        {tabs.map((tab) => {
          const isActive = selectedIndex === tab.id;

          return (
            <Tabs.Tab
              key={tab.id}
              value={tab.id}
              className={combinedTabButtonClassName}
            >
              {isActive && (
                <motion.div
                  layoutId={layoutId}
                  className={styles.tabSlider}
                  transition={{
                    type: "spring",
                    stiffness: 380,
                    damping: 30,
                  }}
                />
              )}

              <span className={styles.buttonText}>{tab.label}</span>
            </Tabs.Tab>
          );
        })}
      </Tabs.List>

      <Tabs.Panel className={styles.panel} value={selectedIndex}>
        {children}
      </Tabs.Panel>
    </Tabs.Root>
  );
});

AnimatedTabs.displayName = "AnimatedTabs";