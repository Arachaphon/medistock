import ConfirmButton from '../components/ConfirmButton.tsx'
import { isStockStaff, roleOf } from '../domain/permissions.ts'
import { createSeedState, OWNER } from '../domain/seed.ts'
import type { StaffRole } from '../domain/types.ts'
import { setRecipient, setRole } from '../domain/users.ts'
import type { PageProps } from './props.ts'

export default function SettingsPage({ state, setState, notify }: PageProps) {
  return (
    <>
      <h2>ตั้งค่าสิทธิ์และผู้รับแจ้งเตือน</h2>
      <p className="hint">เห็นเฉพาะ "เจ้าของ" · ทุกคนสลับชื่อได้ จึงยังไม่ใช่ระบบสิทธิ์จริง</p>
      <ul className="list">
        {state.users.map((u) => (
          <li key={u} className="card user-setting" data-user={u}>
            <strong>{u}</strong>
            {u === OWNER ? (
              <small>เจ้าของ (สิทธิ์คงที่)</small>
            ) : (
              <label>
                ระดับสิทธิ์
                <select
                  className="input"
                  name="role"
                  value={roleOf(state, u)}
                  onChange={(e) => {
                    const role = e.target.value as StaffRole
                    setState((s) => setRole(s, u, role))
                  }}
                >
                  <option value="manager">ผู้จัดการสต็อก</option>
                  <option value="issuer">เบิกอย่างเดียว</option>
                </select>
              </label>
            )}
            {isStockStaff(state, u) && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={state.recipients.includes(u)}
                  onChange={(e) => {
                    const selected = e.target.checked
                    setState((s) => setRecipient(s, u, selected))
                  }}
                />
                รับแจ้งเตือนในแชตจำลอง
              </label>
            )}
          </li>
        ))}
      </ul>
      <p className="hint">LINE Official Account ส่งข้อความเตือนถึงเพื่อนทุกคนเวลา 08:00</p>
      <ConfirmButton
        label="คืนค่าข้อมูลตัวอย่าง"
        question="ลบข้อมูลทั้งหมดในเครื่องนี้และกลับเป็นข้อมูลตัวอย่าง? กู้คืนไม่ได้"
        onConfirm={() => {
          setState({ ...createSeedState(), currentUser: OWNER })
          notify('คืนค่าข้อมูลตัวอย่างแล้ว')
        }}
      />
    </>
  )
}
