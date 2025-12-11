<!-- src/components/chat/StatusPopup.vue -->
<template>
  <div class="status-popup-overlay" @click.self="close()">
    <div class="status-popup">
      <div class="status-popup-content">
        <h4>Update Answer Status</h4>
        <form @submit.prevent="submitStatus">
          <div class="radio-option">
            <input
              type="radio"
              id="status-received"
              name="status"
              value="Answer received"
              v-model="selectedStatus"
            />
            <label for="status-received">Answer received</label>
          </div>
          <div class="radio-option">
            <input
              type="radio"
              id="status-inaccurate"
              name="status"
              value="Answer inaccurate"
              v-model="selectedStatus"
            />
            <label for="status-inaccurate">Answer inaccurate</label>
          </div>
          <div class="radio-option">
            <input
              type="radio"
              id="status-not-received"
              name="status"
              value="Answer not received"
              v-model="selectedStatus"
            />
            <label for="status-not-received">Answer not received</label>
          </div>
          <div class="popup-buttons">
            <button type="button" class="btn btn-secondary btn-sm" @click="close">
              Cancel
            </button>
            <button type="submit" class="btn btn-primary btn-sm">Update</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  messageId: {
    type: [Number, String],
    required: true
  }
});
const emit = defineEmits(['updated', 'close']);

const selectedStatus = ref('Answer received');

function submitStatus() {
  emit('updated', { messageId: props.messageId, status: selectedStatus.value });
  close();
}

function close() {
  emit('close');
}
</script>

<style scoped>
.status-popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.status-popup {
  background: #fff;
  border-radius: 8px;
  padding: 1rem;
  width: 280px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

.status-popup-content h4 {
  margin-bottom: 0.75rem;
}

.radio-option {
  margin-bottom: 0.5rem;
}

.popup-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
}
</style>
