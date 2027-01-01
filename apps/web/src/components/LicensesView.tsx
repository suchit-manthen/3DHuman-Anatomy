const LICENSE_ROWS = [
  {
    layer: (
      <>
        Application Code (<code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>apps/web</code>,{" "}
        <code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>apps/api</code>,{" "}
        <code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>pipeline/</code>)
      </>
    ),
    license: "MIT License",
    details: "Active · Separate work aggregating runtime GLB meshes without DRM",
  },
  {
    layer: (
      <>
        Male Whole-Body Atlas (<code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>public/models/male/*.glb</code>, 3,478 organs)
      </>
    ),
    license: "CC BY-SA 4.0",
    details:
      "Active · Z-Anatomy (Kousaku Okubo, Gauthier Kervyn, Colline Brassard, Christophe Céleste), derived from BodyParts3D © DBCLS (CC BY 4.0), Draco GLB adaptation via Anatria3D. Includes 13 recovered manifest structures from upstream Z-Anatomy visceral_male.glb (4 parathyroids, 5 digestive omenta/mesocolon/soft palate, and 4 respiratory pharynx/nasal mucosa) — 0 missing manifest nodes.",
  },
  {
    layer: (
      <>
        Female Native Organs &amp; Pelvis (<code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>public/models/female/*.glb</code>, 264 organs)
      </>
    ),
    license: "CC BY 4.0",
    details: (
      <>
        Active · NIH Human Reference Atlas (HuBMAP Consortium, v1.5{" "}
        <code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>3d-vh-f-united.glb</code>), derived from NLM Visible Human Female (wider female pelvis, C1–L6 spine, reproductive organs, simplified mammary/breast anatomy, and trunk viscera). Composed at runtime with shared Z-Anatomy whole-body systems (CC BY-SA 4.0) while files remain strictly separate on disk.
      </>
    ),
  },
  {
    layer: (
      <>
        Standalone HD Reference Organs (<code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>public/models/hd/*.glb</code>, 27 multi-part organs)
      </>
    ),
    license: "CC BY 4.0",
    details: (
      <>
        Active · NIH Human Reference Atlas (HuBMAP Consortium, v1.1–v1.4, 3,285,861 triangles across 729 sub-structures, 10.47 MB Draco-compressed), including Allen Human Brain Atlas (<code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>brain_hra.glb</code>, 283 structures), Stony Brook Large Intestine v1.3, Yao Lab Lymph Node v1.4, and NLM Visible Human Male &amp; Female organs (lungs, liver, kidneys, spleen, pancreas, spinal cord, eye, blood micro-vasculature, pelvis, main bronchi, palatine tonsil, placenta, prostate, uterus, mammary gland, etc.). Losslessly Draco-compressed with smooth normals and strictly separated from <code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>male/</code> (CC BY-SA 4.0).
      </>
    ),
  },
  {
    layer: (
      <>
        Standalone HD Lesson Models (<code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>public/models/lessons/*.glb</code>)
      </>
    ),
    license: "CC BY 4.0",
    details: (
      <>
        Active · NIH Human Reference Atlas (HuBMAP Consortium, v1.3{" "}
        <code className="rounded px-1 py-0.5 font-mono text-[11px]" style={{ background: "var(--surface-subtle)" }}>3d-vh-m-heart.glb</code>, 163,321 triangles), derived from NLM Visible Human Male (complete 4-valve apparatus, dedicated interventricular septum, and all 5 papillary muscles), Draco-compressed losslessly.
      </>
    ),
  },
  {
    layer: "Original Curated Clinical Notes & Quizzes",
    license: "CC BY 4.0",
    details: "Active · Educational seed reference",
  },
  {
    layer: "Anatomical Ontologies",
    license: "FMA CC BY 4.0 · UBERON CC BY 3.0",
    details: "Verified ontology IDs read directly from embedded NIH HRA GLB extras",
  },
];

export function LicensesView() {
  return (
    <div className="thin-scroll h-full overflow-y-auto px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6 sm:space-y-8">
        <header className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Open-Source Licenses, Attribution &amp; Provenance</h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Corpus Atlas is <strong>100% free</strong> with no paywalls, no ads, and no DRM. Application code, Male meshes, and Female meshes
            are stored in strictly separated directories so every dataset retains the exact license chosen by its authors.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            <a href="/models/LICENSE" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1.5 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--accent)" }}>
              View Raw Models LICENSE
            </a>
            <a href="/models/NOTICE" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1.5 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--accent)" }}>
              View Full Upstream NOTICE
            </a>
            <a href="/models/male/manifest.json" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1.5 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}>
              Male Manifest (CC BY-SA 4.0)
            </a>
            <a href="/models/female/manifest_female.json" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1.5 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}>
              Female Manifest (CC BY 4.0)
            </a>
            <a href="/models/hd/hd_manifest.json" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1.5 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}>
              HD Organs Manifest (CC BY 4.0)
            </a>
            <a href="/models/hd/LICENSE" target="_blank" rel="noreferrer" className="rounded border px-2.5 py-1.5 font-medium underline-offset-2 hover:underline" style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}>
              HD Organs LICENSE
            </a>
          </div>
        </header>

        {/* Mobile Stacked Cards (zero horizontal clipping at 360px / 390px) */}
        <section className="space-y-3 sm:hidden">
          {LICENSE_ROWS.map((row, idx) => (
            <article
              key={idx}
              className="space-y-1.5 rounded-lg border p-3.5 text-xs"
              style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}
            >
              <div className="font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
                {row.layer}
              </div>
              <span
                className="inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium"
                style={{ borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-tint)" }}
              >
                {row.license}
              </span>
              <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {row.details}
              </p>
            </article>
          ))}
        </section>

        {/* Tablet & Desktop Table */}
        <section className="hidden overflow-x-auto rounded-lg border sm:block" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}>
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-xs font-semibold" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
                <th className="px-4 py-3">Layer / Active Dataset</th>
                <th className="px-4 py-3">License</th>
                <th className="px-4 py-3">Status &amp; Required Attribution</th>
              </tr>
            </thead>
            <tbody className="divide-y text-xs" style={{ borderColor: "var(--border-hairline)" }}>
              {LICENSE_ROWS.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3 font-medium">{row.layer}</td>
                  <td className="px-4 py-3">{row.license}</td>
                  <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>
                    {row.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-lg border p-4 text-sm leading-relaxed sm:p-5" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}>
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
