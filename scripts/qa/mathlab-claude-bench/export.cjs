// Read-only export of the 26 exam papers + their latest analysis, for the Claude benchmark. No user data.
const fs = require('fs');
const { PrismaClient } = require('/Users/bagsoseon/orca/todays-math/node_modules/@prisma/client');
const url = fs.readFileSync('/Volumes/새 볼륨/mathlab/.env', 'utf8').match(/^DIRECT_URL=(.+)$/m)[1].trim().replace(/^"|"$/g, '');
const prisma = new PrismaClient({ datasources: { db: { url } } });
(async () => {
  const out = await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    await tx.$executeRawUnsafe("SET LOCAL statement_timeout = '30s'");
    const papers = await tx.$queryRawUnsafe(`
      select p.id, t.slug tenant, p.subject::text subject, p.grade, p.category, p.unit, p."examScope" "examScope",
             p."examType" "examType", p."fileUrls" "fileUrls", p."fileType" "fileType", p."schoolName" "schoolName", p."createdAt" "createdAt"
      from "ExamPaper" p left join "Tenant" t on t.id = p."tenantId" order by p."createdAt"`);
    const analyses = await tx.$queryRawUnsafe(`
      select distinct on (a."examPaperId") a."examPaperId" "examPaperId", a.questions, a.summary, a."modelVersion" "modelVersion",
             a."analyzedAt" "analyzedAt", a."createdAt" "createdAt", a."totalQuestions" "totalQuestions", a."totalPoints" "totalPoints"
      from "ExamAnalysis" a order by a."examPaperId", a."createdAt" desc`);
    return { papers, analyses };
  }, { timeout: 90000 });
  fs.writeFileSync(process.argv[2], JSON.stringify(out, (_, v) => (typeof v === 'bigint' ? Number(v) : v), 1));
  console.log('papers', out.papers.length, 'analyses', out.analyses.length);
  await prisma.$disconnect();
})().catch(async (e) => { console.error('ERR', e.message.slice(0, 300)); await prisma.$disconnect(); process.exit(1); });
