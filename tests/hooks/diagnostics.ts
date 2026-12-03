import type { TestInfo } from "@playwright/test";

export async function attachFailureContext(testInfo: TestInfo) {
  if (testInfo.status === testInfo.expectedStatus || testInfo.status === "skipped") {
    return;
  }

  await testInfo.attach("failure-context", {
    contentType: "application/json",
    body: JSON.stringify({
      title: testInfo.title,
      titlePath: testInfo.titlePath,
      project: testInfo.project.name,
      status: testInfo.status,
      expectedStatus: testInfo.expectedStatus,
      retry: testInfo.retry,
      workerIndex: testInfo.workerIndex,
      errors: testInfo.errors.map((error) => error.message),
    }, null, 2),
  });
}
