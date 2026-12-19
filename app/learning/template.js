import styles from "./transition.module.css";

export default function LearningTemplate({ children }) {
  return <div className={styles.enter}>{children}</div>;
}
