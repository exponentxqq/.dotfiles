import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EXEC_ENV_LINE, makeChange, makeProject, makeSkillsRoot, rmrf, runBin, tasksDoc, tempDir } from './helpers.mjs';

// /tmp 独立演练：不碰真实仓库工件，只写系统临时目录与 /tmp/spec-flow/<唯一变更名>/。
test('集成：独立 openspec 项目按四技能顺序跑六条命令', () => {
  const project = makeProject();
  const skillsRoot = makeSkillsRoot(tempDir('spec-check-skills-'));
  const change = `integration-${process.pid}-${Date.now()}`;
  const snapshotPath = path.join('/tmp/spec-flow', change, 'routing.md');
  const env = { DSH_SKILLS_ROOT: skillsRoot };
  try {
    const groups = Array.from({ length: 6 }, (_, g) => ({
      n: g + 1,
      title: `批次组 ${g + 1}`,
      tasks: Array.from({ length: 6 }, (_, i) => ({
        id: `${g + 1}.${i + 1}`,
        text: `实现需求${'补充说明'.repeat(26)}；范围：tools/spec-check/lib/g${g + 1}-t${i + 1}.mjs；验证：node -e "process.exit(0)"`,
      })),
    }));
    makeChange(project, change, {
      tasks: tasksDoc(groups),
      materials: true,
      designExtra: `${EXEC_ENV_LINE(change)}\n栈识别结论：纯文档/技能类 → writing-skills`,
    });
    fs.mkdirSync(path.join('/tmp/spec-flow', change), { recursive: true });
    fs.writeFileSync(
      path.join('/tmp/spec-flow', change, 'progress.md'),
      `# ${change} 派发台账\n\n${Array.from({ length: 36 }, (_, i) => `- T${Math.floor(i / 6) + 1}.${(i % 6) + 1} | scope=tools/spec-check/lib/g${Math.floor(i / 6) + 1}-t${(i % 6) + 1}.mjs | agent=apply-x | state=done | at=2026-01-01T10:00+08:00 | src=receipt | route=opencode-go/deepseek-v4.1-flash | reason=${'核对通过'.repeat(100)}`).join('\n')}\n`,
    );

    // 1) spec-plan：开工前置 + 路由静态核对
    const plan = runBin('preflight-plan', ['--change', change, '--repo', project], { cwd: project, env });
    assert.equal(plan.code, 0);
    assert.match(plan.stdout, /VERDICT ready/);
    const routeStatic = runBin('route-check', [], { cwd: project, env });
    assert.equal(routeStatic.code, 0);
    assert.match(routeStatic.stdout, /VERDICT ok-static/);

    // 2) spec-workflow：编排开工前置
    const flow = runBin('preflight-flow', ['--change', change, '--repo', project], { cwd: project, env });
    assert.equal(flow.code, 0);
    assert.match(flow.stdout, /VERDICT ready/);

    // 3) spec-apply：入口自检 + 显式写快照
    const apply = runBin('preflight-apply', ['--change', change, '--repo', project, '--write-snapshot'], { cwd: project, env });
    assert.equal(apply.code, 0);
    assert.match(apply.stdout, /VERDICT ready/);
    const applyWindow = apply.stdout.split('\n').find((line) => line.startsWith('WINDOW '));
    assert.ok(applyWindow, 'preflight-apply 应输出 WINDOW 行');
    assert.match(applyWindow, /^WINDOW active=0 tasks=8 ids=/);
    assert.match(applyWindow, /parallel=8/);
    assert.match(applyWindow, /ids=1\.1,1\.2,1\.3,1\.4,1\.5,1\.6,2\.1,2\.2 /);
    assert.match(apply.stdout, /TASK 1\.1 /);
    assert.match(apply.stdout, /^DEFER n=28 ids=/m);
    assert.doesNotMatch(apply.stdout, /^GROUP /m);
    assert.ok(apply.stdout.trimEnd().split('\n').length <= 25);
    assert.equal(fs.existsSync(snapshotPath), true);
    const snapshotText = fs.readFileSync(snapshotPath, 'utf8');
    assert.match(snapshotText, /^- apply_light=/m);
    assert.match(snapshotText, /^- apply_standard=/m);
    assert.match(snapshotText, /^- apply_heavy=/m);
    assert.doesNotMatch(snapshotText, /^- apply=/m);

    // 4) 写后校验快照
    const routeSnapshot = runBin('route-check', ['--snapshot', snapshotPath], { cwd: project, env });
    assert.equal(routeSnapshot.code, 0);
    assert.match(routeSnapshot.stdout, /VERDICT ok-static/);
    assert.match(routeSnapshot.stdout, /snapshot=.*stage=apply covered=8/);

    // 5) 恢复：判段 + 当前组 + 有界输出
    const recover = runBin('recover', ['--change', change, '--repo', project], { cwd: project, env });
    assert.equal(recover.code, 0);
    assert.match(recover.stdout, /SEGMENT=apply/);
    const recoverWindow = recover.stdout.split('\n').find((line) => line.startsWith('WINDOW '));
    assert.ok(recoverWindow, 'recover 应输出 WINDOW 行');
    assert.match(recoverWindow, /^WINDOW active=0 tasks=8 ids=/);
    assert.match(recoverWindow, /parallel=8/);
    assert.match(recoverWindow, /ids=1\.1,1\.2,1\.3,1\.4,1\.5,1\.6,2\.1,2\.2 /);
    assert.match(recover.stdout, /TASK 1\.1 /);
    assert.match(recover.stdout, /NEXT=执行：再加载 spec-apply，从就绪窗口继续（不重跑已完成任务）/);
    assert.match(recover.stdout, /VERDICT apply/);
    assert.ok(recover.stdout.trimEnd().split('\n').length <= 35);
    assert.ok(Buffer.byteLength(recover.stdout) <= 6000);
  } finally {
    rmrf(project);
    rmrf(skillsRoot);
    rmrf(path.join('/tmp/spec-flow', change));
  }
});
