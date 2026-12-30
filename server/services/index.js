import { accountServices } from './accounts.js'
import { adminDirectoryServices } from './adminDirectory.js'
import { administrationServices } from './administration.js'
import { businessContext } from './foundation.js'
import { gradeServices } from './grades.js'
import { reportServices } from './reports.js'
import { schoolYearServices } from './schoolYear.js'
import { studentServices } from './students.js'
import { studentPortalServices } from './studentPortal.js'
import { teacherPermissionServices } from './teacherPermissions.js'
import { teacherPortalServices } from './teacherPortal.js'

export function createBusinessServices(pool, { clock, fixtureSnapshots = false } = {}) {
  const run = businessContext(pool)
  return {
    run,
    accounts: accountServices(run),
    administration: administrationServices(run, clock),
    students: studentServices(run, clock),
    studentPortal: studentPortalServices(run, clock),
    teacherPortal: teacherPortalServices(run, clock),
    teacherPermissions: teacherPermissionServices(run),
    grades: gradeServices(run),
    reports: reportServices(run, { fixtureSnapshots }),
    directory: adminDirectoryServices(run, clock),
    schoolYear: schoolYearServices(run, clock),
  }
}
