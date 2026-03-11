-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Mar 11, 2026 at 06:43 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `atm_simulation`
--

-- --------------------------------------------------------

--
-- Table structure for table `cards`
--

CREATE TABLE `cards` (
  `id` varchar(50) NOT NULL,
  `holder` varchar(100) DEFAULT NULL,
  `number` varchar(30) DEFAULT NULL,
  `pin` varchar(6) DEFAULT NULL,
  `balance` decimal(15,2) DEFAULT NULL,
  `fee` decimal(10,2) DEFAULT NULL,
  `type` varchar(50) DEFAULT NULL,
  `brandHTML` text DEFAULT NULL,
  `cssClass` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `cards`
--

INSERT INTO `cards` (`id`, `holder`, `number`, `pin`, `balance`, `fee`, `type`, `brandHTML`, `cssClass`) VALUES
('amex', 'Alice Wong', '3782 •••• •••• 9012', '111111', 7555.00, 15.00, 'AMEX', '<div class=\"tc-brand-amex\">AMERICAN<br>EXPRESS</div>', 'card-amex'),
('jcb', 'Charlie Davis', '3566 •••• •••• 7890', '333333', 12750.00, 8.00, 'JCB', '<div class=\"tc-brand-jcb\">JCB</div>', 'card-jcb'),
('mastercard', 'Jane Smith', '5412 •••• •••• 5678', '654321', 8500.00, 10.00, 'MASTERCARD', '<div class=\"tc-brand-mc\"><div class=\"tc-mc-r\"></div><div class=\"tc-mc-o\"></div></div>', 'card-mastercard'),
('unionpay', 'Bob Brown', '6225 •••• •••• 3456', '222222', 32000.00, 5.00, 'UNIONPAY', '<div class=\"tc-brand-union\">UNION<br>PAY</div>', 'card-unionpay'),
('visa', 'John Doe', '4539 •••• •••• 1234', '123456', 15000.00, 12.00, 'VISA', '<div class=\"tc-brand-visa\">VISA</div>', 'card-visa');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `cards`
--
ALTER TABLE `cards`
  ADD PRIMARY KEY (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
