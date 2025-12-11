<script setup>
import { watch, toRefs } from 'vue'
import Swal from 'sweetalert2'
import 'sweetalert2/dist/sweetalert2.min.css'

const props = defineProps({
  show: Boolean,
  user: Object,
  isEdit: Boolean
})
const emit = defineEmits(['save', 'close'])

watch(() => props.show, async (val) => {
  if (val) {
    let formValues = {
      username: props.user?.username || '',
      role: props.user?.role || 'User',
      password: '',
      confirmPassword: ''
    }

    const { value: result, isConfirmed } = await Swal.fire({
      title: props.isEdit ? 'Edit user' : 'Create user',
      html: `
        <input id="swal-username" class="swal2-input" placeholder="Username" value="${formValues.username}" autocomplete="off">
        <select id="swal-role" class="swal2-select">
          <option value="User" ${formValues.role === 'User' ? 'selected' : ''}>User</option>
          <option value="Tester" ${formValues.role === 'Tester' ? 'selected' : ''}>Tester</option>
          <option value="Administrator" ${formValues.role === 'Administrator' ? 'selected' : ''}>Administrator</option>
        </select>
        <input id="swal-password" type="password" class="swal2-input" placeholder="${props.isEdit ? 'New password (optional)' : 'Password'}" autocomplete="new-password">
        <input id="swal-confirm" type="password" class="swal2-input" placeholder="Repeat password" autocomplete="new-password">
      `,
      focusConfirm: false,
      showCancelButton: true,
      preConfirm: () => {
        const username = document.getElementById('swal-username').value.trim()
        const role = document.getElementById('swal-role').value
        const password = document.getElementById('swal-password').value
        const confirmPassword = document.getElementById('swal-confirm').value

        // Validation
        if (!username) return Swal.showValidationMessage('Username required')
        if (!props.isEdit && !password) return Swal.showValidationMessage('Password required')
        if (password !== confirmPassword) return Swal.showValidationMessage('Passwords do not match')
        return { username, role, password }
      }
    })

    if (isConfirmed && result) {
      let toSave = {
        id: props.user?.id,
        username: result.username,
        role: result.role
      }
      if (result.password) toSave.password = result.password
      emit('save', toSave, props.isEdit)
    }
    emit('close')
  }
})
</script>
<template><!-- no real template, SweetAlert2 handles UI --></template>
