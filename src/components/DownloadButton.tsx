import type { ReactNode } from "react";
import styles from "./DownloadButton.module.css";

interface DownloadButtonProps {
	icon: ReactNode;
	platform: string;
	filename: string;
	href: string;
}

export default function DownloadButton({ icon, platform, filename, href }: DownloadButtonProps) {
	return (
		<a
			className={styles.card}
			href={href}
			download
		>
			<span className={styles.icon}>{icon}</span>
			<span className={styles.platform}>{platform}</span>
			<span className={styles.filename}>{filename}</span>
		</a>
	);
}
