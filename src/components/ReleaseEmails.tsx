"use client";

import { useEffect, useState } from "react";
import { getCachedSession } from "@/lib/twin-auth";
import styles from "@/app/admin/page.module.css";

// The admin page's "Release emails" card (see /api/admin/release-newsletter).

type Send = {
	version: string;
	recipients: number;
	sent: number;
	failed: number;
	started_at: string;
	finished_at: string | null;
};

type Status = { switchedOn: boolean; secretSet: boolean; sends: Send[] };

function authHeader() {
	return { Authorization: `Bearer ${getCachedSession()?.access_token ?? ""}` };
}

export function ReleaseEmails() {
	const [status, setStatus] = useState<Status | null>(null);
	const [problem, setProblem] = useState("");
	const [result, setResult] = useState("");
	const [sending, setSending] = useState(false);

	useEffect(() => {
		let gone = false;
		fetch("/api/admin/release-newsletter", { headers: authHeader() })
			.then(async (res) => {
				const data = await res.json();
				if (gone) return;
				if (res.ok) setStatus(data);
				else setProblem(data.error || "Could not load");
			})
			.catch(() => {
				if (!gone) setProblem("Could not load");
			});
		return () => {
			gone = true;
		};
	}, []);

	const sendTest = async () => {
		setSending(true);
		setResult("");
		try {
			const res = await fetch("/api/admin/release-newsletter", { method: "POST", headers: authHeader() });
			const data = await res.json();
			setResult(res.ok ? data.message : data.error || "Not sent");
		} catch {
			setResult("Not sent");
		}
		setSending(false);
	};

	return (
		<div className={styles.card}>
			<div className={styles.cardHeader}>
				<h2 className={styles.cardTitle}>Release emails</h2>
			</div>
			{!status ? (
				<div className={styles.empty}>{problem || "Loading…"}</div>
			) : (
				<>
					<p className={styles.subtitle} style={{ padding: "12px 16px" }}>
						Sending on a new release: <strong>{status.switchedOn ? "on" : "off"}</strong> · Secret on the website:{" "}
						<strong>{status.secretSet ? "set" : "missing"}</strong>
					</p>
					<div style={{ padding: "0 16px 12px" }}>
						<button className={`${styles.btn} ${styles.btnSecondary}`} onClick={sendTest} disabled={sending}>
							{sending ? "Sending..." : "Send latest release email to me"}
						</button>
						{result && <p className={styles.subtitle}>{result}</p>}
					</div>
					{status.sends.length === 0 ? (
						<div className={styles.empty}>No release has been emailed to subscribers yet.</div>
					) : (
						<div style={{ overflowX: "auto" }}>
							<table className={styles.table}>
								<thead>
									<tr>
										<th>Release</th>
										<th>Recipients</th>
										<th>Sent</th>
										<th>Failed</th>
										<th>When (UTC)</th>
									</tr>
								</thead>
								<tbody>
									{status.sends.map((send) => (
										<tr key={send.version}>
											<td>{send.version}</td>
											<td>{send.recipients}</td>
											<td>{send.sent}</td>
											<td>{send.failed}</td>
											<td>
												{send.finished_at
													? send.finished_at.replace("T", " ").slice(0, 16)
													: "did not finish"}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</>
			)}
		</div>
	);
}
