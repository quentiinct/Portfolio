import Image, { type StaticImageData } from "next/image";
import featherShot from "@/assets/feather.webp";
import firstcutShot from "@/assets/firstcut.webp";
import { LINKS } from "@/content/links";
import type { Content, Tool } from "@/content/types";
import { StageView } from "./StageView";
import styles from "./Tools.module.css";

type ToolProps = {
  tool: Tool;
  icon: "feather" | "scissors";
  image: StaticImageData;
  sizes: string;
  code: string;
  download: string;
  className: string;
};

function ToolEntry({ tool, icon, image, sizes, code, download, className }: ToolProps) {
  return (
    <article className={`${styles.tool} ${className}`}>
      <div className={styles.window} data-lean>
        <div className={styles.pane}>
          <Image src={image} alt={tool.imageAlt} sizes={sizes} className={styles.shot} />
        </div>
      </div>
      <StageView kind={icon} announces className={styles.icon} />
      <div className={styles.text}>
        <h3 className={styles.name}>{tool.name}</h3>
        <p className={styles.pitch}>{tool.pitch}</p>
        <dl className={styles.facts}>
          {tool.facts.map((fact) => (
            <div key={fact.term} className="rise">
              <dt>{fact.term}</dt>
              <dd>{fact.detail}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.stack}>{tool.stack}</p>
        <div className={styles.actions}>
          <a href={download} className="button">
            {tool.downloadLabel}
          </a>
          <a href={code} className="textLink">
            {tool.codeLabel}
          </a>
        </div>
      </div>
    </article>
  );
}

export function Tools({ content }: { content: Content }) {
  const { tools } = content;
  return (
    <section id="outils" className={`section ${styles.tools}`}>
      <div className="wrap">
        <h2 className="unveil">{tools.title}</h2>
        <p className="lead">{tools.intro}</p>
        <ToolEntry
          tool={tools.feather}
          icon="feather"
          image={featherShot}
          sizes="(min-width: 64rem) min(50vw, 54rem), 92vw"
          code={LINKS.feather}
          download={LINKS.featherDownload}
          className={styles.feather}
        />
        <ToolEntry
          tool={tools.firstcut}
          icon="scissors"
          image={firstcutShot}
          sizes="(min-width: 64rem) min(38vw, 34rem), 92vw"
          code={LINKS.firstcut}
          download={LINKS.firstcutDownload}
          className={styles.firstcut}
        />
      </div>
    </section>
  );
}
