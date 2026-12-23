"use client";

import { useRef } from "react";
import { EMAIL, LINKS } from "@/content/links";
import type { Content } from "@/content/types";
import type { StageHandle } from "@/lib/scene/client";
import styles from "./Contact.module.css";
import { CopyEmail } from "./CopyEmail";
import { StageView } from "./StageView";

export function Contact({ contact }: { contact: Content["contact"] }) {
  const stageRef = useRef<StageHandle | null>(null);

  return (
    <div className={styles.frame}>
      <section id="contact" className={`section ${styles.contact}`}>
        <StageView
          kind="keyhole"
          announces
          className={styles.stage}
          onReady={(stage) => {
            stageRef.current = stage;
          }}
          onLost={() => {
            stageRef.current = null;
          }}
        />
        <div className="wrap">
          <h2 className="unveil">
            {contact.title.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
          <p className={`lead ${styles.lead}`}>{contact.text}</p>
          <a href={`mailto:${EMAIL}`} className={styles.email}>
            {EMAIL.split("@")[0]}
            <wbr />@{EMAIL.split("@")[1]}
          </a>
          <div className={styles.actions}>
            <CopyEmail
              email={EMAIL}
              label={contact.copy}
              copied={contact.copied}
              failed={contact.copyFailed}
              onCopied={() => stageRef.current?.send({ type: "poke" })}
            />
            <nav aria-label={contact.elsewhere}>
              <ul className={styles.elsewhere}>
                <li>
                  <a href={LINKS.linkedIn} className="textLink">
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a href={LINKS.github} className="textLink">
                    GitHub
                  </a>
                </li>
                <li>
                  <a href={LINKS.hackTheBox} className="textLink">
                    Hack The Box
                  </a>
                </li>
                <li>
                  <a href={LINKS.tryHackMe} className="textLink">
                    TryHackMe
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </section>
    </div>
  );
}
