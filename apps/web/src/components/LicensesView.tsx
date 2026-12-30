export function LicensesView() {
  return (
    <div className="thin-scroll h-full overflow-y-auto px-6 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Open-Source Licenses, Attribution &amp; Provenance</h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Corpus Atlas is <strong>100% free</strong> with no paywalls, no ads, and no DRM. Application code, Male meshes, and Female meshes
            are stored in strictly separated directories so every dataset retains the exact license chosen by its authors.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            <a href="/models/LICENSE" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--accent)" }}>
              View Raw Models LICENSE
            </a>
            <a href="/models/NOTICE" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--accent)" }}>
              View Full Upstream NOTICE
            </a>
            <a href="/models/male/manifest.json" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}>
              Male Manifest (CC BY-SA 4.0)
            </a>
            <a href="/models/female/manifest_female.json" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}>
              Female Manifest (CC BY 4.0)
            </a>
          </div>
        </header>

        <section className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}>
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-xs font-semibold" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
                <th className="px-4 py-3">Layer / Active Dataset</th>
                <th className="px-4 py-3">License</th>
                <th className="px-4 py-3">Status &amp; Required Attribution</th>
              </tr>
            </thead>
            <tbody className="divide-y text-xs" style={{ borderColor: "var(--border-hairline)" }}>
              <tr>
                <td className="px-4 py-3 font-medium">Application Code (`apps/web`, `apps/api`, `pipeline/`)</td>
                <td className="px-4 py-3">MIT License</td>
                <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>Active · Separate work aggregating runtime GLB meshes without DRM</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Male Whole-Body Atlas (`public/models/male/*.glb`, 3,478 organs)</td>
                <td className="px-4 py-3">CC BY-SA 4.0</td>
                <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>
                  Active · Z-Anatomy (Kousaku Okubo, Gauthier Kervyn, Colline Brassard, Christophe Céleste), derived from BodyParts3D © DBCLS (CC BY 4.0), Draco GLB adaptation via Anatria3D.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Female Native Organs &amp; Pelvis (`public/models/female/*.glb`, 264 organs)</td>
                <td className="px-4 py-3">CC BY 4.0</td>
                <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>
                  Active · NIH Human Reference Atlas (HuBMAP Consortium, v1.5 `3d-vh-f-united.glb`), derived from NLM Visible Human Female (wider female pelvis, C1–L6 spine, reproductive organs, simplified mammary/breast anatomy, and trunk viscera). Composed at runtime with shared Z-Anatomy whole-body systems (`CC BY-SA 4.0`) while files remain strictly separate on disk.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Original Curated Clinical Notes &amp; Quizzes</td>
                <td className="px-4 py-3">CC BY 4.0</td>
                <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>Active · Educational seed reference</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Anatomical Ontologies</td>
                <td className="px-4 py-3">FMA CC BY 4.0 · UBERON CC BY 3.0</td>
                <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>Verified ontology IDs read directly from embedded NIH HRA GLB extras</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="rounded-lg border p-5 text-sm leading-relaxed" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}>
          <h2 className="text-base font-semibold">Excluded Sources &amp; Medical Disclaimer</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs" style={{ color: "var(--text-secondary)" }}>
            <li>
              <strong>StatPearls (CC BY-NC-ND 4.0)</strong> is excluded because No-Derivatives forbids summarizing or converting entries into quizzes.
            </li>
            <li>
              <strong>OpenStax Anatomy &amp; Physiology 2e (CC BY-NC-SA 4.0)</strong> is avoided in favor of CC BY 4.0 material.
            </li>
            <li>
              <strong>Educational Use Only:</strong> Corpus Atlas is not a medical device and must not be used for clinical diagnosis, treatment, or surgical planning.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
