variable "project" {
  type    = string
  default = "odooassistant"
}
variable "location" {
  type        = string
  description = "Région autorisée par l'abonnement"
}
variable "vm_size" {
  type        = string
  description = "Taille de la VM (4 vCPU / 16 Go conseillés)"
}
variable "ssh_public_key" {
  type = string
}
