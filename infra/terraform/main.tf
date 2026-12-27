# IaC-01/02 : réseau, machine virtuelle (hôte du cluster K3s) et IP publique
terraform {
  required_version = ">= 1.5"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
  # IaC-05 : état distant, verrouillé par bail sur le blob (voir scripts/up.sh)
  backend "azurerm" {
    container_name = "tfstate"
    key            = "odooassistant.tfstate"
  }
}

provider "azurerm" {
  features {}
}

resource "azurerm_resource_group" "rg" {
  name     = "rg-${var.project}"
  location = var.location
}

module "network" {
  source              = "./modules/network"
  project             = var.project
  location            = azurerm_resource_group.rg.location
  resource_group_name = azurerm_resource_group.rg.name
}

module "vm" {
  source              = "./modules/vm"
  project             = var.project
  location            = azurerm_resource_group.rg.location
  resource_group_name = azurerm_resource_group.rg.name
  subnet_id           = module.network.subnet_id
  size                = var.vm_size
  ssh_public_key      = var.ssh_public_key
}
