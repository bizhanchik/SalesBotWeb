<script setup>
import { watch } from 'vue'
import Swal from 'sweetalert2'
import 'sweetalert2/dist/sweetalert2.min.css'

const props = defineProps({
  show: Boolean,
  user: Object
})
const emit = defineEmits(['delete', 'close'])

watch(() => props.show, async (val) => {
  if (val) {
    const result = await Swal.fire({
      title: 'Confirm deletion',
      text: `Are you sure you want to delete user "${props.user?.username}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel'
    })
    if (result.isConfirmed) {
      emit('delete', props.user)
    }
    emit('close')
  }
})
</script>
<template><!-- no template --></template>
